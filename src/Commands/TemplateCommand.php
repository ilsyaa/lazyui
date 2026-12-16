<?php

namespace LazyUI\Commands;

use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

use function Laravel\Prompts\confirm;
use function Laravel\Prompts\intro;
use function Laravel\Prompts\select;
use function Laravel\Prompts\text;

class TemplateCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lazy:template
        {template? : Template name to generate (e.g. crud)}
        {--resource= : Resource slug / route prefix (e.g. products)}
        {--model= : Eloquent model class or name (e.g. Product)}
        {--panel= : Optional preset/panel path (e.g. admin)}
        {--layout= : Blade layout view to extend (auto-detected if omitted)}
        {--force : Overwrite existing generated files}
        {--skip-components : Skip checking and publishing missing LazyUI components}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate ready-to-use LazyUI page/feature templates (e.g. CRUD with DataTable)';

    /**
     * Columns ignored when introspecting a database table for CRUD forms.
     *
     * @var list<string>
     */
    protected array $ignoredColumns = [
        'id',
        'password',
        'remember_token',
        'email_verified_at',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'two_factor_confirmed_at',
        'created_at',
        'updated_at',
        'deleted_at',
    ];

    public function handle(): int
    {
        if ($this->input->isInteractive()) {
            intro('LazyUI · Template Generator');
        }

        $templates = $this->availableTemplates();
        if ($templates === []) {
            $this->components->error('No templates found in LazyUI package.');

            return self::FAILURE;
        }

        $templateKey = $this->resolveTemplate($templates);
        if ($templateKey === null) {
            return self::FAILURE;
        }

        $meta = $templates[$templateKey];

        return match ($templateKey) {
            'crud', 'crud-single' => $this->generateCrud($meta, $templateKey),
            'auth-split', 'auth-card', 'auth-full' => $this->generateAuth($meta, $templateKey),
            'errors' => $this->generateErrors($meta, $templateKey),
            'emails' => $this->generateEmails($meta, $templateKey),
            default => $this->unsupportedTemplate($templateKey),
        };
    }

    protected function unsupportedTemplate(string $templateKey): int
    {
        $this->components->error("Template '{$templateKey}' does not have a registered generator.");

        return self::FAILURE;
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    protected function availableTemplates(): array
    {
        $templatesDir = $this->templatesRoot();
        if (! File::isDirectory($templatesDir)) {
            return [];
        }

        $templates = [];
        foreach (File::directories($templatesDir) as $dir) {
            $key = basename($dir);
            $metaFile = "{$dir}/template.json";
            if (! File::exists($metaFile)) {
                continue;
            }

            $decoded = json_decode(File::get($metaFile), true);
            if (is_array($decoded)) {
                $decoded['_dir'] = $dir;
                $templates[$key] = $decoded;
            }
        }

        ksort($templates);

        return $templates;
    }

    protected function templatesRoot(): string
    {
        return __DIR__.'/../../templates';
    }

    /**
     * @param  array<string, array<string, mixed>>  $templates
     */
    protected function resolveTemplate(array $templates): ?string
    {
        $arg = trim((string) ($this->argument('template') ?? ''));
        if ($arg !== '') {
            $key = Str::slug($arg);
            if (! array_key_exists($key, $templates)) {
                $this->components->error("Template '{$arg}' not found. Available: ".implode(', ', array_keys($templates)));

                return null;
            }

            return $key;
        }

        $keys = array_keys($templates);
        if (! $this->input->isInteractive() || count($keys) === 1) {
            return $keys[0];
        }

        $options = [];
        foreach ($templates as $key => $meta) {
            $label = (string) ($meta['label'] ?? Str::headline($key));
            $desc = (string) ($meta['description'] ?? '');
            $options[$key] = $desc !== '' ? "{$label} — {$desc}" : $label;
        }

        return (string) select(
            label: 'Which template would you like to generate?',
            options: $options,
            default: $keys[0],
        );
    }

    /**
     * @param  array<string, mixed>  $meta
     */
    protected function generateCrud(array $meta, string $templateKey): int
    {
        $resource = $this->resolveResource();
        if ($resource === null) {
            return self::FAILURE;
        }

        $model = $this->resolveModel($resource);
        $panel = $this->resolvePanel();
        $layout = $this->resolveLayout($panel);
        $fields = $this->resolveFields($model);

        $this->checkRequiredComponents($meta, $fields);

        $replacements = $this->buildCrudReplacements($resource, $model, $panel, $layout, $fields);
        $templateDir = (string) $meta['_dir'];
        $createdFiles = [];

        // 1. Controller
        $controllerDir = $panel !== ''
            ? app_path('Http/Controllers/'.Str::studly($panel))
            : app_path('Http/Controllers');
        $controllerFile = "{$controllerDir}/{$replacements['controllerClass']}.php";

        if ($this->writeFromStub("{$templateDir}/php/controller.stub", $controllerFile, $replacements)) {
            $createdFiles[] = Str::after($controllerFile, base_path().DIRECTORY_SEPARATOR);
        }

        // 2. Views
        $viewsDir = $panel !== ''
            ? resource_path("views/{$panel}/{$resource}")
            : resource_path("views/{$resource}");

        $viewStubDir = "{$templateDir}/views";
        foreach (File::files($viewStubDir) as $stubFile) {
            $targetName = Str::beforeLast($stubFile->getFilename(), '.stub');
            $targetFile = "{$viewsDir}/{$targetName}";
            if ($this->writeFromStub($stubFile->getPathname(), $targetFile, $replacements)) {
                $createdFiles[] = Str::after($targetFile, base_path().DIRECTORY_SEPARATOR);
            }
        }

        // 3. Routes
        $routeResult = $this->appendCrudRoutes($resource, $panel, $templateKey, $replacements);
        if ($routeResult !== null) {
            $createdFiles[] = $routeResult;
        }

        $this->newLine();
        if ($createdFiles !== []) {
            $this->components->success("Template '{$templateKey}' generated for '{$resource}'.");
            $this->components->bulletList($createdFiles);
        } else {
            $this->components->info('No files were written.');
        }

        $url = $panel !== '' ? "/{$panel}/{$resource}" : "/{$resource}";
        $this->components->info("Visit {$url} once your model & migration are ready.");
        $this->newLine();

        return self::SUCCESS;
    }

    /**
     * Generates all standard Laravel HTTP error views into resources/views/errors/.
     *
     * @param  array<string, mixed>  $meta
     */
    protected function generateErrors(array $meta, string $templateKey): int
    {
        $this->checkRequiredComponents($meta, []);

        $viewsDir = resource_path('views/errors');
        $templateDir = (string) $meta['_dir'];
        $viewStubDir = "{$templateDir}/views";

        if (File::isDirectory($viewsDir) && File::files($viewsDir) !== [] && ! $this->option('force') && $this->input->isInteractive()) {
            if (confirm('Existing error views in resources/views/errors/ will be replaced. Continue?', default: true)) {
                $this->input->setOption('force', true);
            } else {
                $this->components->info('Cancelled.');

                return self::SUCCESS;
            }
        }

        $createdFiles = [];
        foreach (File::files($viewStubDir) as $stubFile) {
            $targetName = Str::beforeLast($stubFile->getFilename(), '.stub');
            $targetFile = "{$viewsDir}/{$targetName}";
            if ($this->writeFromStub($stubFile->getPathname(), $targetFile, [])) {
                $createdFiles[] = Str::after($targetFile, base_path().DIRECTORY_SEPARATOR);
            }
        }

        $this->newLine();
        if ($createdFiles !== []) {
            $this->components->success("Template '{$templateKey}' published to resources/views/errors/.");
            $this->components->bulletList($createdFiles);
        } else {
            $this->components->info('No files were written.');
        }

        $this->components->info('Laravel will automatically render these views for HTTP errors (401, 402, 403, 404, 419, 429, 500, 503).');
        $this->newLine();

        return self::SUCCESS;
    }

    /**
     * Generates all plug-and-play Blade email templates into resources/views/{resource}/ (default: emails).
     *
     * @param  array<string, mixed>  $meta
     */
    protected function generateEmails(array $meta, string $templateKey): int
    {
        $rawResource = trim((string) ($this->option('resource') ?? ''));
        if ($rawResource === '' && $this->input->isInteractive()) {
            $rawResource = text(
                label: 'Email views folder inside resources/views/ (e.g. emails)',
                default: 'emails',
                required: true,
                validate: fn (string $value): ?string => Str::slug($value) === ''
                    ? 'Folder name must contain alphanumeric characters.'
                    : null,
            );
        }

        $folder = Str::slug($rawResource !== '' ? $rawResource : 'emails');
        $viewsDir = resource_path("views/{$folder}");
        $templateDir = (string) $meta['_dir'];
        $viewStubDir = "{$templateDir}/views";

        if (File::isDirectory($viewsDir) && File::allFiles($viewsDir) !== [] && ! $this->option('force') && $this->input->isInteractive()) {
            if (confirm("Existing email views in resources/views/{$folder}/ will be replaced. Continue?", default: true)) {
                $this->input->setOption('force', true);
            } else {
                $this->components->info('Cancelled.');

                return self::SUCCESS;
            }
        }

        $replacements = [
            'viewPrefix' => $folder,
        ];

        $createdFiles = [];
        foreach (File::allFiles($viewStubDir) as $stubFile) {
            $relativePath = str_replace('\\', '/', $stubFile->getRelativePathname());
            $targetRelative = Str::beforeLast($relativePath, '.stub');
            $targetFile = "{$viewsDir}/{$targetRelative}";
            if ($this->writeFromStub($stubFile->getPathname(), $targetFile, $replacements)) {
                $createdFiles[] = Str::after($targetFile, base_path().DIRECTORY_SEPARATOR);
            }
        }

        sort($createdFiles);

        $this->newLine();
        if ($createdFiles !== []) {
            $this->components->success("Template '{$templateKey}' published to resources/views/{$folder}/.");
            $this->components->bulletList($createdFiles);
        } else {
            $this->components->info('No files were written.');
        }

        $this->components->info("Use in any Mailable or Notification: view: '{$folder}.auth.verify-email' (pass variables via with: [...]).");
        $this->newLine();

        return self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $meta
     */
    protected function generateAuth(array $meta, string $templateKey): int
    {
        $rawResource = trim((string) ($this->option('resource') ?? ''));
        if ($rawResource === '' && $this->input->isInteractive()) {
            $rawResource = text(
                label: 'Auth folder / route prefix (e.g. auth)',
                default: 'auth',
                required: true,
                validate: fn (string $value): ?string => Str::slug($value) === ''
                    ? 'Folder / route prefix must contain alphanumeric characters.'
                    : null,
            );
        }

        $resource = Str::slug($rawResource !== '' ? $rawResource : 'auth');
        $panel = $this->resolvePanel();

        $this->checkRequiredComponents($meta, []);

        $viewPrefix = $panel !== '' ? "{$panel}.{$resource}" : $resource;
        $routePrefix = $panel !== '' ? "{$panel}.{$resource}" : $resource;

        $replacements = [
            'resource' => $resource,
            'viewPrefix' => $viewPrefix,
            'routePrefix' => $routePrefix,
        ];

        $templateDir = (string) $meta['_dir'];
        $viewsDir = $panel !== ''
            ? resource_path("views/{$panel}/{$resource}")
            : resource_path("views/{$resource}");

        $createdFiles = [];
        $viewStubDir = "{$templateDir}/views";
        foreach (File::files($viewStubDir) as $stubFile) {
            $targetName = Str::beforeLast($stubFile->getFilename(), '.stub');
            $targetFile = "{$viewsDir}/{$targetName}";
            if ($this->writeFromStub($stubFile->getPathname(), $targetFile, $replacements)) {
                $createdFiles[] = Str::after($targetFile, base_path().DIRECTORY_SEPARATOR);
            }
        }

        $routeResult = $this->appendAuthRoutes($resource, $panel, $templateKey, $viewPrefix, $routePrefix);
        if ($routeResult !== null) {
            $createdFiles[] = $routeResult;
        }

        $this->newLine();
        if ($createdFiles !== []) {
            $this->components->success("Template '{$templateKey}' generated for '{$resource}'.");
            $this->components->bulletList($createdFiles);
        } else {
            $this->components->info('No files were written.');
        }

        $url = $panel !== '' ? "/{$panel}/{$resource}/login" : "/{$resource}/login";
        $this->components->info("Visit {$url} to preview your authentication views.");
        $this->newLine();

        return self::SUCCESS;
    }

    protected function appendAuthRoutes(
        string $resource,
        string $panel,
        string $templateKey,
        string $viewPrefix,
        string $routePrefix,
    ): ?string {
        $routeFile = $panel !== '' && File::exists(base_path("routes/{$panel}.php"))
            ? base_path("routes/{$panel}.php")
            : base_path('routes/web.php');

        if (! File::exists($routeFile)) {
            return null;
        }

        $relativeRoute = Str::after($routeFile, base_path().DIRECTORY_SEPARATOR);
        $existing = File::get($routeFile);
        $marker = "// LazyUI Template ({$templateKey}): {$viewPrefix}";

        if (str_contains($existing, $marker)) {
            $this->components->info("Routes for '{$routePrefix}' already exist in {$relativeRoute}.");

            return null;
        }

        $prefix = $panel !== '' ? "{$panel}/{$resource}" : $resource;

        $block = <<<PHP

{$marker}
Route::prefix('{$prefix}')->name('{$routePrefix}.')->group(function () {
    Route::view('login', '{$viewPrefix}.login')->name('login');
    Route::view('register', '{$viewPrefix}.register')->name('register');
    Route::view('forgot-password', '{$viewPrefix}.forgot-password')->name('password.request');
    Route::view('reset-password/{token}', '{$viewPrefix}.reset-password')->name('password.reset');
    Route::view('verify-email', '{$viewPrefix}.verify-email')->name('verification.notice');
    Route::view('confirm-password', '{$viewPrefix}.confirm-password')->name('password.confirm');
    Route::view('two-factor-challenge', '{$viewPrefix}.two-factor-challenge')->name('two-factor.login');
});
PHP;

        File::append($routeFile, "\n".ltrim($block, "\n")."\n");

        return "{$relativeRoute} (routes appended)";
    }

    protected function resolveResource(): ?string
    {
        $raw = trim((string) ($this->option('resource') ?? ''));

        if ($raw === '' && $this->input->isInteractive()) {
            $raw = text(
                label: 'Resource slug (plural, e.g. products, users, invoices)',
                placeholder: 'products',
                required: 'Resource slug is required.',
                validate: fn (string $value): ?string => Str::slug($value) === ''
                    ? 'Resource slug must contain alphanumeric characters.'
                    : null,
            );
        }

        $slug = Str::slug($raw);
        if ($slug === '') {
            $this->components->error('The --resource option is required (e.g. --resource=products).');

            return null;
        }

        return $slug;
    }

    protected function resolveModel(string $resource): string
    {
        $defaultModel = Str::studly(Str::singular($resource));
        $raw = trim((string) ($this->option('model') ?? ''));

        if ($raw === '' && $this->input->isInteractive()) {
            $raw = text(
                label: 'Eloquent Model name',
                default: $defaultModel,
                required: true,
            );
        }

        $normalized = $raw !== '' ? $raw : $defaultModel;

        return Str::studly(class_basename(str_replace('/', '\\', $normalized)));
    }

    protected function resolvePanel(): string
    {
        $explicit = $this->option('panel');
        if (is_string($explicit)) {
            return Str::slug(trim($explicit));
        }

        if (! $this->input->isInteractive()) {
            return '';
        }

        $detected = $this->detectPanels();
        if ($detected === []) {
            return '';
        }

        $options = ['' => 'None (App root — layouts.app & routes/web.php)'];
        foreach ($detected as $panel) {
            $options[$panel] = "{$panel} ({$panel}.layouts.app & routes/{$panel}.php)";
        }

        return (string) select(
            label: 'Attach this template to an existing preset panel?',
            options: $options,
            default: $detected[0],
        );
    }

    /**
     * @return list<string>
     */
    protected function detectPanels(): array
    {
        $viewsDir = resource_path('views');
        if (! File::isDirectory($viewsDir)) {
            return [];
        }

        $panels = [];
        $ignored = ['components', 'lazy-components', 'docs', 'layouts', 'presets', 'vendor', 'errors', 'mail'];

        foreach (File::directories($viewsDir) as $dir) {
            $name = basename($dir);
            if (in_array($name, $ignored, true)) {
                continue;
            }
            if (File::exists("{$dir}/layouts/app.blade.php")) {
                $panels[] = $name;
            }
        }

        sort($panels);

        return $panels;
    }

    protected function resolveLayout(string $panel): string
    {
        $explicit = trim((string) ($this->option('layout') ?? ''));
        if ($explicit !== '') {
            return $explicit;
        }

        if ($panel !== '' && File::exists(resource_path("views/{$panel}/layouts/app.blade.php"))) {
            return "{$panel}.layouts.app";
        }

        return 'layouts.app';
    }

    /**
     * Introspects Eloquent Model table columns when available, falling back to starter fields.
     *
     * @return list<array{name: string, label: string, component: string, inputType: string, rule: string, searchable: bool, nullable: bool}>
     */
    protected function resolveFields(string $model): array
    {
        $fqn = "App\\Models\\{$model}";

        if (class_exists($fqn) && is_subclass_of($fqn, Model::class)) {
            try {
                /** @var Model $instance */
                $instance = new $fqn;
                $table = $instance->getTable();
                if (Schema::hasTable($table)) {
                    $columns = Schema::getColumns($table);
                    $fields = [];

                    foreach ($columns as $col) {
                        $name = (string) ($col['name'] ?? '');
                        if ($name === '' || in_array($name, $this->ignoredColumns, true) || Str::endsWith($name, '_id')) {
                            continue;
                        }

                        $fields[] = $this->mapColumnToField(
                            $name,
                            strtolower((string) ($col['type_name'] ?? 'varchar')),
                            strtolower((string) ($col['type'] ?? '')),
                            (bool) ($col['nullable'] ?? false),
                        );
                    }

                    if ($fields !== []) {
                        return array_slice($fields, 0, 8);
                    }
                }
            } catch (\Throwable) {
                // Fall back to starter fields when DB is unavailable
            }
        }

        return [
            [
                'name' => 'name',
                'label' => 'Name',
                'component' => 'input',
                'inputType' => 'text',
                'rule' => "['required', 'string', 'max:255']",
                'searchable' => true,
                'nullable' => false,
            ],
            [
                'name' => 'description',
                'label' => 'Description',
                'component' => 'textarea',
                'inputType' => 'text',
                'rule' => "['nullable', 'string']",
                'searchable' => true,
                'nullable' => true,
            ],
            [
                'name' => 'is_active',
                'label' => 'Active',
                'component' => 'switch',
                'inputType' => 'checkbox',
                'rule' => "['boolean']",
                'searchable' => false,
                'nullable' => false,
            ],
        ];
    }

    /**
     * @return array{name: string, label: string, component: string, inputType: string, rule: string, searchable: bool, nullable: bool}
     */
    protected function mapColumnToField(string $name, string $typeName, string $fullType, bool $nullable): array
    {
        $label = Str::headline($name);
        $req = $nullable ? "'nullable'" : "'required'";

        if ($typeName === 'bool' || $typeName === 'boolean' || $fullType === 'tinyint(1)' || Str::startsWith($name, ['is_', 'has_'])) {
            return [
                'name' => $name,
                'label' => $label,
                'component' => 'switch',
                'inputType' => 'checkbox',
                'rule' => "['boolean']",
                'searchable' => false,
                'nullable' => $nullable,
            ];
        }

        if (in_array($typeName, ['text', 'mediumtext', 'longtext'], true)) {
            return [
                'name' => $name,
                'label' => $label,
                'component' => 'textarea',
                'inputType' => 'text',
                'rule' => "[{$req}, 'string']",
                'searchable' => true,
                'nullable' => $nullable,
            ];
        }

        if (in_array($typeName, ['int', 'integer', 'bigint', 'smallint', 'mediumint', 'tinyint'], true)) {
            return [
                'name' => $name,
                'label' => $label,
                'component' => 'number-input',
                'inputType' => 'number',
                'rule' => "[{$req}, 'integer']",
                'searchable' => false,
                'nullable' => $nullable,
            ];
        }

        if (in_array($typeName, ['decimal', 'numeric', 'float', 'double', 'real'], true)) {
            return [
                'name' => $name,
                'label' => $label,
                'component' => 'number-input',
                'inputType' => 'decimal',
                'rule' => "[{$req}, 'numeric']",
                'searchable' => false,
                'nullable' => $nullable,
            ];
        }

        if ($typeName === 'date') {
            return [
                'name' => $name,
                'label' => $label,
                'component' => 'date-picker',
                'inputType' => 'date',
                'rule' => "[{$req}, 'date']",
                'searchable' => false,
                'nullable' => $nullable,
            ];
        }

        if (str_contains($name, 'email')) {
            return [
                'name' => $name,
                'label' => $label,
                'component' => 'input',
                'inputType' => 'email',
                'rule' => "[{$req}, 'email', 'max:255']",
                'searchable' => true,
                'nullable' => $nullable,
            ];
        }

        return [
            'name' => $name,
            'label' => $label,
            'component' => 'input',
            'inputType' => 'text',
            'rule' => "[{$req}, 'string', 'max:255']",
            'searchable' => true,
            'nullable' => $nullable,
        ];
    }

    /**
     * @param  array<string, mixed>  $meta
     * @param  list<array{name: string, label: string, component: string, inputType: string, rule: string, searchable: bool, nullable: bool}>  $fields
     */
    protected function checkRequiredComponents(array $meta, array $fields): void
    {
        if ($this->option('skip-components')) {
            return;
        }

        $required = is_array($meta['requires'] ?? null) ? $meta['requires'] : [];
        $fieldComponents = array_map(static fn (array $f): string => $f['component'], $fields);

        $allRequired = array_values(array_unique(array_merge($required, $fieldComponents)));
        $missing = array_values(array_filter(
            $allRequired,
            static fn (string $comp): bool => ! File::isDirectory(resource_path("views/lazy-components/{$comp}")),
        ));

        if ($missing === []) {
            return;
        }

        $list = implode(', ', $missing);
        if (! $this->input->isInteractive()) {
            $this->components->warn("Missing LazyUI components: {$list}. Run 'php artisan lazy:component <name>' to publish them.");

            return;
        }

        if (confirm("Missing LazyUI components ({$list}). Publish them now?", default: true)) {
            foreach ($missing as $comp) {
                $this->call('lazy:component', [
                    'name' => $comp,
                    '--silent' => true,
                ]);
            }
        }
    }

    /**
     * @param  list<array{name: string, label: string, component: string, inputType: string, rule: string, searchable: bool, nullable: bool}>  $fields
     * @return array<string, string>
     */
    protected function buildCrudReplacements(
        string $resource,
        string $model,
        string $panel,
        string $layout,
        array $fields,
    ): array {
        $panelStudly = $panel !== '' ? Str::studly($panel) : '';
        $controllerNamespace = $panelStudly !== '' ? "App\\Http\\Controllers\\{$panelStudly}" : 'App\\Http\\Controllers';
        $controllerClass = "{$model}Controller";
        $modelVariable = Str::camel($model);
        $modelLabel = Str::headline($model);
        $resourceTitle = Str::headline($resource);
        $viewPrefix = $panel !== '' ? "{$panel}.{$resource}" : $resource;
        $routePrefix = $panel !== '' ? "{$panel}.{$resource}" : $resource;
        $jsKey = Str::camel(str_replace('-', '_', ($panel !== '' ? "{$panel}_" : '').$resource));

        $dtColumnLines = [];
        $ruleLines = [];
        $sheetFieldLines = [];
        $pageFieldLines = [];
        $pageShowLines = [];
        $sheetShowLines = [];
        $detailFields = [];
        $fieldNames = [];

        foreach ($fields as $field) {
            $name = $field['name'];
            $label = $field['label'];
            $fieldNames[] = $name;
            $detailFields[] = ['name' => $name, 'label' => $label];

            $dtColumnLines[] = "                <x-lazy::datatable.column data=\"{$name}\" label=\"{$label}\" />";
            $ruleLines[] = "            '{$name}' => {$field['rule']},";

            $sheetFieldLines[] = $this->renderBladeField($field, null, '                ');
            $pageField = $this->renderBladeField($field, $modelVariable, '    ');
            if (in_array($field['component'], ['textarea', 'switch'], true)) {
                $pageField = "    <div class=\"sm:col-span-2\">\n    {$pageField}\n    </div>";
            }
            $pageFieldLines[] = $pageField;
            $pageShowLines[] = "            <div class=\"py-3.5 sm:grid sm:grid-cols-3 sm:gap-4\">\n                <dt class=\"text-sm font-medium text-muted\">{$label}</dt>\n                <dd class=\"mt-1 text-sm text-primary sm:col-span-2 sm:mt-0\">{{ \${$modelVariable}->{$name} ?? '—' }}</dd>\n            </div>";
            $sheetShowLines[] = "                <div class=\"py-3 first:pt-0 last:pb-0 sm:grid sm:grid-cols-3 sm:gap-4\">\n                    <dt class=\"text-xs font-medium text-muted\">{$label}</dt>\n                    <dd data-crud-field=\"{$name}\" class=\"mt-1 text-sm text-primary sm:col-span-2 sm:mt-0\">—</dd>\n                </div>";
        }

        return [
            'controllerNamespace' => $controllerNamespace,
            'controllerClass' => $controllerClass,
            'model' => $model,
            'modelFqn' => "App\\Models\\{$model}",
            'modelVariable' => $modelVariable,
            'modelLabel' => $modelLabel,
            'modelLabelLower' => strtolower($modelLabel),
            'resource' => $resource,
            'resourceTitle' => $resourceTitle,
            'resourceLabelLower' => strtolower($resourceTitle),
            'viewPrefix' => $viewPrefix,
            'routePrefix' => $routePrefix,
            'layout' => $layout,
            'tableId' => "{$resource}-table",
            'sheetId' => "{$resource}-sheet",
            'viewSheetId' => "{$resource}-view-sheet",
            'formId' => "{$resource}-form",
            'jsKey' => $jsKey,
            'validationRules' => implode("\n", $ruleLines),
            'datatableColumns' => implode("\n", $dtColumnLines),
            'sheetFormFields' => implode("\n\n", $sheetFieldLines),
            'pageFormFields' => implode("\n\n", $pageFieldLines),
            'pageShowFields' => implode("\n", $pageShowLines),
            'sheetShowFields' => implode("\n", $sheetShowLines),
            'detailFieldsJson' => json_encode($detailFields, JSON_THROW_ON_ERROR | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP),
            'fieldNamesArray' => $this->formatPhpStringList($fieldNames),
        ];
    }

    /**
     * @param  array{name: string, label: string, component: string, inputType: string, rule: string, searchable: bool, nullable: bool}  $field
     */
    protected function renderBladeField(array $field, ?string $modelVariable, string $indent): string
    {
        $name = $field['name'];
        $label = $field['label'];
        $reqAttr = $field['nullable'] ? '' : ' required';
        $valExpr = $modelVariable !== null ? " :value=\"old('{$name}', \${$modelVariable}?->{$name})\"" : '';

        return match ($field['component']) {
            'textarea' => $modelVariable !== null
                ? "{$indent}<x-lazy::textarea name=\"{$name}\" label=\"{$label}\" rows=\"3\"{$reqAttr}>{{ old('{$name}', \${$modelVariable}?->{$name}) }}</x-lazy::textarea>"
                : "{$indent}<x-lazy::textarea name=\"{$name}\" label=\"{$label}\" rows=\"3\"{$reqAttr} />",
            'switch' => $modelVariable !== null
                ? "{$indent}<x-lazy::switch name=\"{$name}\" label=\"{$label}\" :checked=\"(bool) old('{$name}', \${$modelVariable}?->{$name} ?? true)\" />"
                : "{$indent}<x-lazy::switch name=\"{$name}\" label=\"{$label}\" checked />",
            'number-input' => $field['inputType'] === 'decimal'
                ? "{$indent}<x-lazy::number-input name=\"{$name}\" label=\"{$label}\" :step=\"0.01\" :precision=\"2\"{$valExpr}{$reqAttr} />"
                : "{$indent}<x-lazy::number-input name=\"{$name}\" label=\"{$label}\"{$valExpr}{$reqAttr} />",
            'date-picker' => "{$indent}<x-lazy::date-picker name=\"{$name}\" label=\"{$label}\"{$valExpr}{$reqAttr} />",
            default => $field['inputType'] === 'email'
                ? "{$indent}<x-lazy::input name=\"{$name}\" type=\"email\" label=\"{$label}\"{$valExpr}{$reqAttr} />"
                : "{$indent}<x-lazy::input name=\"{$name}\" label=\"{$label}\"{$valExpr}{$reqAttr} />",
        };
    }

    /**
     * @param  list<string>  $items
     */
    protected function formatPhpStringList(array $items): string
    {
        if ($items === []) {
            return '[]';
        }

        $quoted = array_map(static fn (string $v): string => "'{$v}'", $items);

        return '['.implode(', ', $quoted).']';
    }

    /**
     * @param  array<string, string>  $replacements
     */
    protected function writeFromStub(string $stubPath, string $targetPath, array $replacements): bool
    {
        if (File::exists($targetPath) && ! $this->option('force')) {
            $rel = Str::after($targetPath, base_path().DIRECTORY_SEPARATOR);
            if (! $this->input->isInteractive() || ! confirm("File '{$rel}' already exists. Overwrite?", default: false)) {
                $this->components->warn("Skipped existing file: {$rel}");

                return false;
            }
        }

        $content = File::get($stubPath);
        foreach ($replacements as $key => $value) {
            $content = str_replace("{{ {$key} }}", $value, $content);
        }

        File::ensureDirectoryExists(dirname($targetPath));
        File::put($targetPath, $content);

        return true;
    }

    /**
     * @param  array<string, string>  $replacements
     */
    protected function appendCrudRoutes(string $resource, string $panel, string $templateKey, array $replacements): ?string
    {
        $routeFile = $panel !== '' && File::exists(base_path("routes/{$panel}.php"))
            ? base_path("routes/{$panel}.php")
            : base_path('routes/web.php');

        if (! File::exists($routeFile)) {
            return null;
        }

        $relativeRoute = Str::after($routeFile, base_path().DIRECTORY_SEPARATOR);
        $existing = File::get($routeFile);
        $controllerFqn = "\\{$replacements['controllerNamespace']}\\{$replacements['controllerClass']}";

        if (str_contains($existing, "Route::resource('{$resource}', {$controllerFqn}::class)")) {
            $this->components->info("Routes for '{$replacements['routePrefix']}' already exist in {$relativeRoute}.");

            return null;
        }
        $only = $templateKey === 'crud'
            ? "['index', 'create', 'store', 'show', 'edit', 'update']"
            : "['index', 'store', 'show', 'edit', 'update']";

        if ($panel !== '') {
            $block = <<<PHP

// LazyUI Template ({$templateKey}): {$replacements['resourceTitle']}
Route::prefix('{$panel}')->name('{$panel}.')->group(function () {
    Route::delete('{$resource}', [{$controllerFqn}::class, 'destroy'])->name('{$resource}.destroy');
    Route::resource('{$resource}', {$controllerFqn}::class)->only({$only});
});
PHP;
        } else {
            $block = <<<PHP

// LazyUI Template ({$templateKey}): {$replacements['resourceTitle']}
Route::delete('{$resource}', [{$controllerFqn}::class, 'destroy'])->name('{$resource}.destroy');
Route::resource('{$resource}', {$controllerFqn}::class)->only({$only});
PHP;
        }

        File::append($routeFile, "\n".ltrim($block, "\n")."\n");

        return "{$relativeRoute} (routes appended)";
    }
}

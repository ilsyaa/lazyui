<?php

namespace LazyUI\Commands;

use Illuminate\Console\Command;
use Illuminate\Contracts\Console\PromptsForMissingInput;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

use function Laravel\Prompts\confirm;
use function Laravel\Prompts\intro;
use function Laravel\Prompts\search;
use function Laravel\Prompts\spin;

class ComponentCommand extends Command implements PromptsForMissingInput
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lazy:component
        {name : The name of the component.}
        {--silent : Silent mode.}
        {--no-npm : Skip installing npm dependencies.}';

    protected $availableComponents = ['accordion', 'alert', 'autocomplete', 'avatar', 'avatar-upload', 'badge', 'breadcrumb', 'button', 'callout', 'card', 'chart', 'checkbox', 'color-picker', 'command', 'context-menu', 'datatable', 'date-picker', 'dialog', 'dropdown', 'filepond', 'form', 'input', 'layout', 'number-input', 'otp-input', 'pagination', 'popover', 'radio', 'repeater', 'select', 'sheet', 'slider', 'stat', 'steps', 'switch', 'table', 'tabs', 'textarea', 'time-picker', 'timeline', 'tiptap', 'tiptap-document', 'toast'];

    /**
     * External npm dependencies required by specific components.
     *
     * @var array<string, array<string, string>>
     */
    protected array $componentDependencies = [
        'chart' => [
            'apexcharts' => '^8.10.0',
        ],
        'datatable' => [
            'datatables.net' => '^3.1.6',
        ],
        'filepond' => [
            'filepond' => '^4.32.15',
            'filepond-plugin-file-validate-size' => '^2.2.8',
            'filepond-plugin-file-validate-type' => '^1.2.9',
            'filepond-plugin-image-preview' => '^4.6.12',
        ],
        'tiptap' => [
            '@tiptap/core' => '^3.35.1',
            '@tiptap/pm' => '^3.35.1',
            '@tiptap/starter-kit' => '^3.35.1',
            '@tiptap/extension-character-count' => '^3.35.1',
            '@tiptap/extension-highlight' => '^3.35.1',
            '@tiptap/extension-image' => '^3.35.1',
            '@tiptap/extension-placeholder' => '^3.35.1',
            '@tiptap/extension-subscript' => '^3.35.1',
            '@tiptap/extension-superscript' => '^3.35.1',
            '@tiptap/extension-table' => '^3.35.1',
            '@tiptap/extension-task-item' => '^3.35.1',
            '@tiptap/extension-task-list' => '^3.35.1',
            '@tiptap/extension-text-align' => '^3.35.1',
            '@tiptap/extension-text-style' => '^3.35.1',
        ],
        'tiptap-document' => [
            '@tiptap/core' => '^3.35.1',
            '@tiptap/pm' => '^3.35.1',
            '@tiptap/starter-kit' => '^3.35.1',
            '@tiptap/extension-highlight' => '^3.35.1',
            '@tiptap/extension-image' => '^3.35.1',
            '@tiptap/extension-placeholder' => '^3.35.1',
            '@tiptap/extension-table' => '^3.35.1',
            '@tiptap/extension-task-item' => '^3.35.1',
            '@tiptap/extension-task-list' => '^3.35.1',
            '@tiptap/extension-text-align' => '^3.35.1',
            '@tiptap/extension-text-style' => '^3.35.1',
            'mammoth' => '^1.11.0',
            'docx' => '^9.5.0',
        ],
    ];

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Publish LazyUI components';

    /**
     * Execute the console command.
     */
    public function handle(): void
    {
        $name = str()->slug($this->argument('name'));
        $silent = (bool) $this->option('silent');

        if (! $silent && $this->input->isInteractive()) {
            intro('LazyUI · Component Publisher');
        }

        if ($name == 'all') {
            if ($this->input->isInteractive() && ! confirm(label: 'Publish all LazyUI components?', default: false)) {
                return;
            }
            foreach ($this->availableComponents as $component) {
                $this->call('lazy:component', ['name' => $component, '--silent' => true]);
            }
            $this->components->success('All components published.');
            $this->components->bulletList($this->availableComponents);
            $this->newLine();

            return;
        }

        if (! in_array(strtolower($name), array_map('strtolower', $this->availableComponents))) {
            $this->components->error("Component '{$name}' not found.");
            $this->components->bulletList($this->availableComponents);
            $this->newLine();

            return;
        }

        $component = $this->publishComponent($name);
        $js = $this->publishJs($name);
        $css = $this->publishCss($name);

        if (! $this->option('no-npm')) {
            $this->installNpmDependencies(strtolower($name), (bool) $silent);
        }

        if (! $silent) {
            $this->components->success("Component '{$name}' published.");
            $include = [];
            if ($component) {
                $include[] = "resources/views/lazy-components/{$name}";
            }
            if ($js) {
                $include[] = "resources/js/lazy/components/{$name}.js";
            }
            if ($css) {
                $include[] = "resources/css/lazy/components/{$name}.css";
            }
            $this->components->bulletList($include);
            $this->newLine();
        }
    }

    protected function publishComponent(string $name): bool
    {
        $dirComponents = __DIR__.'/../../resources/views/components/'.$name;
        if (! File::isDirectory($dirComponents)) {
            return false;
        }

        if (! File::isDirectory(resource_path('views/lazy-components'))) {
            File::makeDirectory(resource_path('views/lazy-components'), 0777, true);
        }
        File::copyDirectory($dirComponents, resource_path('views/lazy-components/'.$name));

        return true;
    }

    protected function publishJs(string $name): bool
    {
        $fileJs = __DIR__.'/../../resources/js/components/'.$name.'.js';
        if (! File::isFile($fileJs)) {
            return false;
        }

        if (! File::isDirectory(resource_path('js/lazy/components'))) {
            File::makeDirectory(resource_path('js/lazy/components'), 0777, true);
        }
        File::copy($fileJs, resource_path('js/lazy/components/'.$name.'.js'));

        return true;
    }

    protected function publishCss(string $name): bool
    {
        $fileCss = __DIR__.'/../../resources/css/components/'.$name.'.css';
        if (! File::isFile($fileCss)) {
            return false;
        }

        if (! File::isDirectory(resource_path('css/lazy/components'))) {
            File::makeDirectory(resource_path('css/lazy/components'), 0777, true);
        }
        File::copy($fileCss, resource_path('css/lazy/components/'.$name.'.css'));

        $manifestPath = resource_path('css/lazy/components.css');
        $importLine = "@import \"./components/{$name}.css\";";

        if (! File::isFile($manifestPath)) {
            File::put($manifestPath, $importLine."\n");
        } else {
            $content = File::get($manifestPath);
            if (! str_contains($content, $importLine)) {
                File::append($manifestPath, (str_ends_with($content, "\n") ? '' : "\n").$importLine."\n");
            }
        }

        return true;
    }

    protected function installNpmDependencies(string $name, bool $silent): void
    {
        $required = $this->componentDependencies[$name] ?? [];
        if ($required === [] || ! File::isFile(base_path('package.json'))) {
            return;
        }

        $packageJson = json_decode(File::get(base_path('package.json')), true);
        if (! is_array($packageJson)) {
            return;
        }

        $installed = array_merge(
            $packageJson['dependencies'] ?? [],
            $packageJson['devDependencies'] ?? [],
        );

        $missing = [];
        foreach ($required as $pkg => $version) {
            $inPackageJson = array_key_exists($pkg, $installed);
            $inNodeModules = File::isDirectory(base_path("node_modules/{$pkg}"));
            if (! $inPackageJson || ! $inNodeModules) {
                $missing[] = "{$pkg}@{$version}";
            }
        }

        if ($missing === []) {
            return;
        }

        $command = $this->buildPackageManagerCommand($missing);

        $result = (! $silent && $this->input->isInteractive())
            ? spin(
                callback: fn () => Process::path(base_path())->timeout(120)->run($command),
                message: 'Installing npm dependencies: '.implode(', ', array_keys($required)).'...',
            )
            : Process::path(base_path())->timeout(120)->run($command);

        if (! $result->successful() && ! $silent) {
            $this->components->warn('Failed to install npm dependencies automatically. Run manually: '.$command);
        }
    }

    /**
     * @param  list<string>  $packages
     */
    protected function buildPackageManagerCommand(array $packages): string
    {
        $escaped = implode(' ', array_map('escapeshellarg', $packages));

        if (File::isFile(base_path('bun.lock')) || File::isFile(base_path('bun.lockb'))) {
            return "bun add {$escaped}";
        }

        if (File::isFile(base_path('pnpm-lock.yaml'))) {
            return "pnpm add {$escaped}";
        }

        if (File::isFile(base_path('yarn.lock'))) {
            return "yarn add {$escaped}";
        }

        return "npm install {$escaped}";
    }

    protected function promptForMissingArguments(InputInterface $input, OutputInterface $output): void
    {
        if ($this->didReceiveOptions($input)) {
            return;
        }

        if (! $input->getArgument('name')) {
            $choices = ['all' => 'all (Publish every component)'];
            foreach ($this->availableComponents as $component) {
                $choices[$component] = $component;
            }

            $name = search(
                label: 'Which component do you want to publish?',
                options: fn (string $query): array => array_filter(
                    $choices,
                    static fn (string $label, string $key): bool => $query === ''
                        || str_contains(strtolower($key), strtolower($query))
                        || str_contains(strtolower($label), strtolower($query)),
                    ARRAY_FILTER_USE_BOTH,
                ),
                placeholder: 'Type to filter (e.g. datatable, button, all)...',
            );
            $input->setArgument('name', (string) $name);
        }
    }
}

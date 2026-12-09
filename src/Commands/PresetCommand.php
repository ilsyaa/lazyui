<?php

namespace LazyUI\Commands;

use Illuminate\Console\Command;
use Illuminate\Contracts\Console\PromptsForMissingInput;
use Illuminate\Support\Facades\File;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

use function Laravel\Prompts\confirm;
use function Laravel\Prompts\intro;
use function Laravel\Prompts\select;
use function Laravel\Prompts\text;

class PresetCommand extends Command implements PromptsForMissingInput
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lazy:preset
        {path : The path of your preset.}
        {--preset= : The preset template to install.}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate preset panel.';

    /**
     * Reserved preset path names.
     *
     * @var list<string>
     */
    protected array $reservedPaths = ['components', 'lazy', 'lazy-components'];

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        if ($this->input->isInteractive()) {
            intro('LazyUI · Preset Generator');
        }

        $path = str()->slug(trim((string) $this->argument('path')));

        if ($path === '') {
            $this->components->error('The preset path is required and cannot be empty.');

            return self::FAILURE;
        }

        if (in_array($path, $this->reservedPaths, true)) {
            $this->components->error("The preset path '{$path}' is reserved. Please choose another name.");

            return self::FAILURE;
        }

        $presets = $this->availablePresets();

        if ($presets === []) {
            $this->components->error('No presets found.');

            return self::FAILURE;
        }

        $preset = $this->resolvePreset($presets);
        if ($preset === null) {
            return self::FAILURE;
        }

        $generated = $this->generatePreset($path, $preset);
        $route = $this->generateRoute($path);

        $this->newLine();
        $list = [];
        if ($generated) {
            $this->components->success("Preset '{$preset}' created");
            $list[] = "resources/views/{$path}";
            if (File::exists(resource_path("js/lazy/presets/{$preset}.js"))) {
                $list[] = "resources/js/lazy/presets/{$preset}.js";
            }
        } else {
            $this->components->info('Preset skipped.');
        }

        if ($route) {
            $this->components->success('Route file created and linked in routes/web.php');
            $list[] = "routes/{$path}.php";
        } else {
            $this->components->info('Route skipped.');
        }

        if (count($list) > 0) {
            $this->components->bulletList($list);
        }
        $this->newLine();

        return self::SUCCESS;
    }

    /**
     * @return list<string>
     */
    protected function availablePresets(): array
    {
        $presetsDir = __DIR__.'/../../resources/views/presets';
        if (! File::isDirectory($presetsDir)) {
            return [];
        }

        $presets = array_map(
            static fn (string $dir): string => basename($dir),
            File::directories($presetsDir),
        );
        sort($presets);

        return $presets;
    }

    /**
     * @param  list<string>  $presets
     */
    protected function resolvePreset(array $presets): ?string
    {
        $preset = $this->option('preset');

        if (is_string($preset) && $preset !== '') {
            $preset = str()->slug($preset);
            if (! in_array($preset, $presets, true)) {
                $this->components->error("Preset '{$preset}' not found.");
                $this->components->bulletList($presets);

                return null;
            }

            return $preset;
        }

        if (count($presets) === 1) {
            return $presets[0];
        }

        $options = [];
        foreach ($presets as $name) {
            $options[$name] = str($name)->replace('-', ' ')->title()->toString();
        }

        return (string) select(
            label: 'Which preset style do you want to use?',
            options: $options,
            default: array_key_first($options),
        );
    }

    protected function generatePreset(string $path, string $preset): bool
    {
        $sourceDir = __DIR__."/../../resources/views/presets/{$preset}";
        $destDir = resource_path("views/{$path}/layouts");

        if (File::isDirectory($destDir)) {
            if (! $this->askConfirm("The preset '{$path}' already exists. Overwrite?", false)) {
                return false;
            }

            File::cleanDirectory($destDir);
        } else {
            File::makeDirectory($destDir, 0777, true, true);
        }

        foreach (File::glob("{$sourceDir}/*.blade.php") as $file) {
            $filename = basename($file);
            $content = str_replace('[path]', $path, File::get($file));

            $destination = $filename === 'example.blade.php'
                ? resource_path("views/{$path}/index.blade.php")
                : "{$destDir}/{$filename}";

            File::put($destination, $content);
        }

        $presetScript = __DIR__."/../../resources/js/presets/{$preset}.js";
        $jsPresetsDir = resource_path('js/lazy/presets');
        if (File::isFile($presetScript)) {
            if (! File::isDirectory($jsPresetsDir)) {
                File::makeDirectory($jsPresetsDir, 0777, true, true);
            }
            File::copy($presetScript, "{$jsPresetsDir}/{$preset}.js");
        }

        return true;
    }

    protected function generateRoute(string $path): bool
    {
        if (! $this->askConfirm("Create a new route file for '{$path}'? (routes/{$path}.php)", true)) {
            return false;
        }

        $routePath = base_path("routes/{$path}.php");
        $stubRouteContent = str_replace('[path]', $path, File::get(__DIR__.'/../../routes/routes.php'));

        if (File::exists($routePath)) {
            if (! $this->askConfirm("The route file 'routes/{$path}.php' already exists. Overwrite?", false)) {
                return false;
            }
        }

        File::put($routePath, $stubRouteContent);

        $webFile = base_path('routes/web.php');
        $webExisting = File::exists($webFile) ? File::get($webFile) : '';
        if (! str_contains($webExisting, "routes/{$path}.php")) {
            $webContent = str_replace('[path]', $path, File::get(__DIR__.'/../../routes/web.php'));
            File::append($webFile, $webContent);
        }

        return true;
    }

    protected function askConfirm(string $label, bool $default = false): bool
    {
        if (! $this->input->isInteractive()) {
            return $default;
        }

        return confirm(label: $label, default: $default);
    }

    protected function promptForMissingArguments(InputInterface $input, OutputInterface $output): void
    {
        if ($this->didReceiveOptions($input)) {
            return;
        }

        $rawPath = (string) $input->getArgument('path');

        if (trim($rawPath) === '') {
            $path = text(
                label: 'What is the name of the layout path you want to generate?',
                placeholder: 'e.g. admin',
                required: 'The layout path is required.',
                validate: fn (string $value): ?string => match (true) {
                    trim($value) === '' => 'The layout path is required.',
                    str()->slug(trim($value)) === '' => 'The layout path must contain valid alphanumeric characters.',
                    in_array(str()->slug(trim($value)), $this->reservedPaths, true) => 'The layout path "'.str()->slug(trim($value)).'" is reserved. Please choose another name.',
                    default => null,
                },
            );

            $input->setArgument('path', $path);
        }
    }
}

<?php

namespace LazyUI\Commands;

use Illuminate\Console\Command;
use Illuminate\Contracts\Console\PromptsForMissingInput;
use Illuminate\Support\Facades\File;

use function Laravel\Prompts\intro;
use function Laravel\Prompts\spin;

class InstallCommand extends Command implements PromptsForMissingInput
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lazy:install';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Install LazyUI to your application.';

    /**
     * Execute the console command.
     */
    public function handle(): void
    {
        if ($this->input->isInteractive()) {
            intro('LazyUI · Installer');
            spin(
                callback: fn () => $this->publishAssets(),
                message: 'Publishing LazyUI assets and configuring Vite...',
            );
        } else {
            $this->publishAssets();
        }

        $this->newLine();
        $this->components->success('LazyUI installed successfully');
        $this->components->bulletList([
            'resources/css/lazy',
            'resources/js/lazy',
            'public/lazy',
        ]);
        $this->newLine();
    }

    protected function publishAssets(): void
    {
        $this->createDirectories();
        $this->copyFiles();
        $this->mergePackageJson();
        $this->configureViteConfig();
        $this->requireComponents();
    }

    protected function createDirectories(): void
    {
        collect([
            resource_path('css/lazy'),
            resource_path('js/lazy'),
            public_path('lazy'),
        ])->each(function ($path) {
            if (!File::isDirectory($path)) {
                File::makeDirectory($path, 0777, true);
            }
        });
    }

    protected function copyFiles(): void
    {
        foreach (['app.css', 'theme.css', 'layout.css'] as $cssFile) {
            File::copy(__DIR__.'/../../resources/css/'.$cssFile, resource_path('css/lazy/'.$cssFile));
        }
        if (! File::isFile(resource_path('css/lazy/components.css'))) {
            File::copy(__DIR__.'/../../resources/css/components.css', resource_path('css/lazy/components.css'));
        }
        if (! File::isDirectory(resource_path('css/lazy/components'))) {
            File::makeDirectory(resource_path('css/lazy/components'), 0777, true);
        }

        File::copy(__DIR__.'/../../resources/js/app.js', resource_path('js/lazy/app.js'));
        File::copyDirectory(__DIR__.'/../../resources/js/core', resource_path('js/lazy/core'));
        if (! File::isDirectory(resource_path('js/lazy/components'))) {
            File::makeDirectory(resource_path('js/lazy/components'), 0777, true);
        }

        File::copyDirectory(__DIR__.'/../../public/lazy', public_path('lazy'));
    }

    protected function mergePackageJson(): void
    {
        $packageRoot = File::get(base_path('package.json'));
        $packageLazy = File::get(__DIR__ . '/../../package.json');

        $package = json_decode($packageRoot, true);
        $lazy = json_decode($packageLazy, true);

        $package = $this->arrayMergeRecursiveDistinct($package, $lazy);

        File::put(
            base_path('package.json'),
            json_encode($package, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );
    }


    protected function arrayMergeRecursiveDistinct(array &$array1, array &$array2): array
    {
        $merged = $array1;

        foreach ($array2 as $key => &$value) {
            if (is_array($value) && isset($merged[$key]) && is_array($merged[$key])) {
                $merged[$key] = $this->arrayMergeRecursiveDistinct($merged[$key], $value);
            } else {
                $merged[$key] = $value;
            }
        }

        return $merged;
    }

    protected function configureViteConfig(): void
    {
        $vitePath = File::isFile(base_path('vite.config.ts'))
            ? base_path('vite.config.ts')
            : base_path('vite.config.js');

        if (! File::isFile($vitePath)) {
            return;
        }

        $content = File::get($vitePath);
        $updated = $content;

        // 1. Register LazyUI entry points inside laravel({ input: [...] })
        if (! str_contains($updated, 'resources/css/lazy/app.css')) {
            $updated = preg_replace(
                '/(input\s*:\s*\[)([\s\S]*?)(\])/m',
                "$1$2    'resources/css/lazy/app.css',\n                'resources/js/lazy/app.js',\n            $3",
                $updated,
                1
            ) ?? $updated;
        }

        // 2. Add lazy-[hash] output naming & vendor chunk splitting if no custom build block exists
        if (! str_contains($updated, 'lazy-[hash]') && ! preg_match('/\bbuild\s*:\s*\{/', $updated)) {
            $isVitePlus = str_contains($updated, 'vite-plus');
            $optionsKey = $isVitePlus ? 'rolldownOptions' : 'rollupOptions';
            $splitBlock = $isVitePlus
                ? "                codeSplitting: {\n                    groups: [\n                        { name: 'vendor-motion', test: /node_modules\\/(motion|framer-motion|motion-dom|motion-utils)/ },\n                        { name: 'vendor-filepond', test: /node_modules\\/filepond/ },\n                        { name: 'vendor-datatables', test: /node_modules\\/datatables\\.net/ },\n                        { name: 'vendor-apexcharts', test: /node_modules\\/(apexcharts|svg\\.js)/ },\n                        { name: 'vendor-tiptap', test: /node_modules\\/(@tiptap|prosemirror)/ },\n                        { name: 'vendor-docx', test: /node_modules\\/(mammoth|docx|jszip)/ },\n                    ],\n                },"
                : "                manualChunks(id) {\n                    if (/node_modules\\/(motion|framer-motion|motion-dom|motion-utils)/.test(id)) return 'vendor-motion';\n                    if (/node_modules\\/filepond/.test(id)) return 'vendor-filepond';\n                    if (/node_modules\\/datatables\\.net/.test(id)) return 'vendor-datatables';\n                    if (/node_modules\\/(apexcharts|svg\\.js)/.test(id)) return 'vendor-apexcharts';\n                    if (/node_modules\\/(@tiptap|prosemirror)/.test(id)) return 'vendor-tiptap';\n                    if (/node_modules\\/(mammoth|docx|jszip)/.test(id)) return 'vendor-docx';\n                },";

            $buildSnippet = <<<JS
    build: {
        {$optionsKey}: {
            output: {
                entryFileNames: (chunkInfo) => {
                    const id = chunkInfo.facadeModuleId || '';
                    if (id.replace(/\\\\/g, '/').includes('/resources/js/lazy/')) {
                        return 'assets/lazy-[hash].js';
                    }
                    return 'assets/[name]-[hash].js';
                },
                assetFileNames: (assetInfo) => {
                    const original = assetInfo.originalFileNames?.[0] || assetInfo.name || '';
                    if (original.replace(/\\\\/g, '/').includes('resources/css/lazy/') || original.includes('lazy')) {
                        return 'assets/lazy-[hash][extname]';
                    }
                    return 'assets/[name]-[hash][extname]';
                },
{$splitBlock}
            },
        },
    },
JS;

            $updated = preg_replace(
                '/(plugins\s*:[\s\S]*?\)\s*,?\s*\n)/m',
                "$1{$buildSnippet}\n",
                $updated,
                1
            ) ?? $updated;
        }

        if ($updated !== $content) {
            File::put($vitePath, $updated);
        }
    }

    protected function requireComponents(): void
    {
        $components = ['layout', 'button', 'dropdown', 'sheet', 'switch'];

        foreach ($components as $component) {
            if (File::isDirectory(__DIR__.'/../../resources/views/components/'.$component)) {
                $this->call('lazy:component', ['name' => $component, '--silent' => true]);
            }
        }
    }
}

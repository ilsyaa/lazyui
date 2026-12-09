<?php

namespace LazyUI;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;
use LazyUI\Commands\ComponentCommand;
use LazyUI\Commands\InstallCommand;
use LazyUI\Commands\PresetCommand;
use LazyUI\Commands\SkillCommand;
use LazyUI\Commands\TemplateCommand;

class LazyServiceProvider extends ServiceProvider {

    public function register(): void {

    }

    public function boot(): void {
        Blade::anonymousComponentPath(resource_path('views/lazy-components'), 'lazy');

        $this->commands([
            PresetCommand::class,
            InstallCommand::class,
            ComponentCommand::class,
            SkillCommand::class,
            TemplateCommand::class,
        ]);
    }
}

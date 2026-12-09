<?php

namespace LazyUI\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

use function Laravel\Prompts\confirm;
use function Laravel\Prompts\intro;
use function Laravel\Prompts\select;
use function Laravel\Prompts\text;

class SkillCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lazy:skill
        {--target= : Target agent skills folder (.agents, .claude, .cursor, or custom path)}
        {--force : Overwrite existing skill files without prompting}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Publish the LazyUI Agent Skill (SKILL.md + references) to your project agent directory';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        if ($this->input->isInteractive()) {
            intro('LazyUI · Agent Skill Publisher');
        }

        $sourceDir = __DIR__.'/../../skills/lazyui';

        if (! File::isDirectory($sourceDir)) {
            $this->components->error('LazyUI skill source directory not found.');

            return self::FAILURE;
        }

        $relativePath = $this->resolveTargetPath();
        $destination = base_path($relativePath);

        if (File::isDirectory($destination) && ! $this->option('force') && $this->input->isInteractive()) {
            if (! confirm("Skill already exists at '{$relativePath}'. Overwrite?", default: true)) {
                return self::SUCCESS;
            }
        }

        File::ensureDirectoryExists(dirname($destination));
        File::copyDirectory($sourceDir, $destination);

        $this->components->success("LazyUI Agent Skill published to '{$relativePath}'.");
        $this->components->bulletList([
            "{$relativePath}/SKILL.md",
            "{$relativePath}/references/",
        ]);
        $this->newLine();

        return self::SUCCESS;
    }

    protected function resolveTargetPath(): string
    {
        $target = $this->option('target');

        if (is_string($target) && trim($target) !== '') {
            $trimmed = trim(str_replace('\\', '/', $target), '/');

            if (! str_contains($trimmed, '/')) {
                return "{$trimmed}/skills/lazyui";
            }

            return $trimmed;
        }

        if (! $this->input->isInteractive()) {
            return '.agents/skills/lazyui';
        }

        $choice = select(
            label: 'Where should the LazyUI skill be published?',
            options: [
                '.agents/skills/lazyui' => '.agents/skills/lazyui (Universal / Antigravity / Codex)',
                '.claude/skills/lazyui' => '.claude/skills/lazyui (Claude Code)',
                '.cursor/skills/lazyui' => '.cursor/skills/lazyui (Cursor)',
                'custom' => 'Custom path...',
            ],
            default: '.agents/skills/lazyui',
        );

        if ($choice === 'custom') {
            $custom = text(
                label: 'Enter relative destination path',
                default: '.agents/skills/lazyui',
                required: true,
            );

            return trim(str_replace('\\', '/', $custom), '/');
        }

        return $choice;
    }
}

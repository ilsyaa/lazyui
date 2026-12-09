// LazyUI Livewire wire:navigate Lifecycle Hooks

const navigateCleanups = new Set();

document.addEventListener('livewire:navigating', () => {
    for (const cleanup of navigateCleanups) {
        try {
            cleanup();
        } catch (error) {
            console.error('LazyUI navigate cleanup error:', error);
        }
    }
});

document.addEventListener('livewire:navigated', () => {
    if (window.LazySettings) {
        window.LazySettings.autoInit();
    }
});

/**
 * Register a cleanup callback that runs on Livewire `livewire:navigating`.
 */
export function onNavigate(cleanup) {
    navigateCleanups.add(cleanup);
    return () => navigateCleanups.delete(cleanup);
}

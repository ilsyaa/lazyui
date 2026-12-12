// LazyUI Shared Fullscreen Toggle ([data-lazy-fullscreen-toggle])
import { on } from './event-handler.js';

export function syncFullscreen() {
    const isFs = Boolean(document.fullscreenElement);

    document.querySelectorAll('[data-lazy-fullscreen-toggle]').forEach((btn) => {
        btn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
        btn.querySelector('[data-fs-enter]')?.classList.toggle('hidden', isFs);
        btn.querySelector('[data-fs-exit]')?.classList.toggle('hidden', !isFs);
    });
}

if (!window.__lazyFullscreenInit) {
    window.__lazyFullscreenInit = true;

    on('click', '[data-lazy-fullscreen-toggle]', () => {
        if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
        } else {
            document.documentElement.requestFullscreen?.().catch(() => {});
        }
    });

    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('livewire:navigated', syncFullscreen);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncFullscreen, { once: true });
    } else {
        syncFullscreen();
    }
}

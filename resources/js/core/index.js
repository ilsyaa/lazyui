// LazyUI Core Barrel Export
import { animate, prefersReducedMotion, spring } from './animate.js';
import { LazyBaseComponent } from './base-component.js';
import { on } from './event-handler.js';
import { onNavigate } from './navigate.js';
import './fullscreen.js';
import './motion.js';
import { scrollLock } from './scroll-lock.js';
import { scrollbar } from './scrollbar.js';

export { animate, LazyBaseComponent, on, onNavigate, prefersReducedMotion, scrollbar, scrollLock, spring };

export const LazyUI = {
    BaseComponent: LazyBaseComponent,
    animate,
    spring,
    on,
    onNavigate,
    scrollbar,
    scrollLock,
};

window.LazyUI = LazyUI;
window.LazyBaseComponent = LazyBaseComponent;

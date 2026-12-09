// Layout JS for dual-sidebar preset (Zero-flicker CSS attribute state + mobile drawer & wire:navigate safe)
import { LazyUI } from '../core/index.js';

const DUAL_MODULE_KEY = 'lazy_dual_module';
const DUAL_PANEL_KEY = 'lazy_dual_panel';
const VALID_MODULES = ['overview', 'automations', 'analytics', 'settings'];

const getDualSidebar = () => document.getElementById('lazy-dual-sidebar');
const getDualPanel = () => getDualSidebar()?.querySelector('[data-dual-panel]') || null;
const getDualBackdrop = () => document.getElementById('lazy-dual-backdrop');
const getDualOpenBtn = () => document.getElementById('lazy-dual-open');
let panelWidthAnim = null;
let panelAnimToken = 0;

function getStoredModule() {
    try {
        const mod = localStorage.getItem(DUAL_MODULE_KEY);
        return VALID_MODULES.includes(mod) ? mod : 'overview';
    } catch {
        return 'overview';
    }
}

function setDualModule(moduleName, persist = true) {
    const target = VALID_MODULES.includes(moduleName) ? moduleName : 'overview';
    document.documentElement.setAttribute('dual-module', target);

    document.querySelectorAll('[data-dual-module]').forEach((btn) => {
        const active = btn.getAttribute('data-dual-module') === target;
        btn.setAttribute('aria-pressed', String(active));
    });

    if (persist) {
        try {
            localStorage.setItem(DUAL_MODULE_KEY, target);
        } catch {
            // Storage unavailable
        }
    }
}

function isPanelCollapsed() {
    try {
        return localStorage.getItem(DUAL_PANEL_KEY) === 'collapsed';
    } catch {
        return false;
    }
}

function setDualPanelCollapsed(collapsed, persist = true, shouldAnimate = false) {
    const panel = getDualPanel();
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    const canAnimate = Boolean(panel && shouldAnimate && isDesktop);
    const fromWidth = canAnimate ? panel.getBoundingClientRect().width : null;

    if (canAnimate) {
        panelWidthAnim?.stop?.();
        panel.style.width = `${fromWidth}px`;
        panel.style.overflow = 'hidden';
    }

    if (collapsed) {
        document.documentElement.setAttribute('dual-panel', 'collapsed');
    } else {
        document.documentElement.removeAttribute('dual-panel');
    }

    if (persist) {
        try {
            localStorage.setItem(DUAL_PANEL_KEY, collapsed ? 'collapsed' : 'open');
        } catch {
            // Storage unavailable
        }
    }

    if (canAnimate) {
        const token = ++panelAnimToken;
        const targetWidth = collapsed ? '0px' : '232px';
        panel.style.opacity = collapsed ? '1' : '0';
        panel.style.pointerEvents = collapsed ? 'none' : '';
        panelWidthAnim = LazyUI.animate(
            panel,
            { width: [`${fromWidth}px`, targetWidth], opacity: collapsed ? [1, 0] : [0, 1] },
            { type: 'spring', stiffness: 420, damping: 40, mass: 1 },
        );
        panelWidthAnim.then(() => {
            if (token !== panelAnimToken) return;
            panelWidthAnim?.cancel?.();
            panel.style.width = '';
            panel.style.overflow = '';
            panel.style.opacity = '';
            panel.style.pointerEvents = '';
            panelWidthAnim = null;
        });
    }
}

function openDualDrawer() {
    const sidebar = getDualSidebar();
    if (!sidebar) return;
    sidebar.setAttribute('data-open', '');
    getDualBackdrop()?.removeAttribute('hidden');
    getDualOpenBtn()?.setAttribute('aria-expanded', 'true');
}

function closeDualDrawer() {
    const sidebar = getDualSidebar();
    if (!sidebar) return;
    sidebar.removeAttribute('data-open');
    getDualBackdrop()?.setAttribute('hidden', '');
    getDualOpenBtn()?.setAttribute('aria-expanded', 'false');
}

LazyUI.on('click', '#lazy-dual-open', openDualDrawer);
LazyUI.on('click', '#lazy-dual-backdrop', closeDualDrawer);

LazyUI.on('click', '[data-dual-module]', (btn) => {
    const mod = btn.getAttribute('data-dual-module');
    if (!mod) return;
    setDualModule(mod, true);
    if (isPanelCollapsed()) {
        setDualPanelCollapsed(false, true, true);
    }
});

LazyUI.on('click', '[data-dual-panel-toggle]', () => {
    setDualPanelCollapsed(!isPanelCollapsed(), true, true);
});

LazyUI.on('click', '[data-lazy-sheet-open]', () => {
    closeDualDrawer();
});

LazyUI.on('keydown', null, (_, event) => {
    if (!getDualSidebar()) return;

    if (event.ctrlKey && event.key.toLowerCase() === 'b' && window.matchMedia('(min-width: 1024px)').matches) {
        const tag = event.target?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !event.target?.isContentEditable) {
            event.preventDefault();
            setDualPanelCollapsed(!isPanelCollapsed(), true, true);
            return;
        }
    }

    if (event.key === 'Escape' && getDualSidebar()?.hasAttribute('data-open')) {
        closeDualDrawer();
    }
});

window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) {
        closeDualDrawer();
    }
});

function initDualSidebar() {
    if (!getDualSidebar()) return;
    setDualModule(getStoredModule(), false);
    setDualPanelCollapsed(isPanelCollapsed(), false);
}

initDualSidebar();
document.addEventListener('livewire:navigated', initDualSidebar);

// Layout JS for sidebar-inset preset (Centralized LazyUI.on + wire:navigate safe)
import { animate, LazyUI, prefersReducedMotion } from '../core/index.js';

const SIDEBAR_MODE_KEY = 'lazy_sidebar_mode';
const getSidebar = () => document.getElementById('lazy-sidebar');
const getSidebarScroller = () => getSidebar()?.querySelector('.overflow-y-auto') || null;
let savedSidebarScrollTop = 0;
let sidebarWidthAnim = null;
let sidebarAnimToken = 0;
let isWireNavigating = false;
let pageAnimControl = null;
let activeFlyoutGroup = null;
let flyoutEl = null;
let flyoutAnimControl = null;

function getSidebarMode() {
    try {
        return localStorage.getItem(SIDEBAR_MODE_KEY) === 'minimal' ? 'minimal' : 'normal';
    } catch {
        return 'normal';
    }
}

function setSidebarMode(mode, shouldAnimate = true) {
    closeNavFlyout();
    const next = mode === 'minimal' ? 'minimal' : 'normal';
    const sidebar = getSidebar();
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    const canAnimate = Boolean(sidebar && shouldAnimate && isDesktop);
    const fromWidth = canAnimate ? sidebar.getBoundingClientRect().width : null;

    if (canAnimate) {
        sidebarWidthAnim?.stop?.();
        sidebar.style.width = `${fromWidth}px`;
        sidebar.style.overflowX = 'hidden';
    }

    document.documentElement.setAttribute('sidebar-mode', next);
    try {
        localStorage.setItem(SIDEBAR_MODE_KEY, next);
    } catch {
        // Storage unavailable
    }
    document.querySelectorAll('[data-lazy-sidebar-toggle]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(next === 'minimal'));
    });

    if (canAnimate) {
        const token = ++sidebarAnimToken;
        const targetWidth = next === 'minimal' ? '60px' : '272px';
        sidebarWidthAnim = LazyUI.animate(
            sidebar,
            { width: [`${fromWidth}px`, targetWidth] },
            { type: 'spring', stiffness: 420, damping: 40, mass: 1 },
        );
        sidebarWidthAnim.then(() => {
            if (token !== sidebarAnimToken) return;
            sidebarWidthAnim?.cancel?.();
            sidebar.style.width = '';
            sidebar.style.overflowX = '';
            sidebarWidthAnim = null;
        });
    }
}

function toggleSidebarMode() {
    setSidebarMode(getSidebarMode() === 'minimal' ? 'normal' : 'minimal', true);
}

setSidebarMode(getSidebarMode(), false);
const getBackdrop = () => document.getElementById('lazy-sidebar-backdrop');
const getOpenBtn = () => document.getElementById('lazy-sidebar-open');
const getProfileMenu = () => document.getElementById('lazy-profile-menu');
const getProfileToggle = () => document.querySelector('[data-lazy-profile-toggle]');

function closeProfileMenu() {
    const menu = getProfileMenu();
    if (!menu) return;
    menu.setAttribute('hidden', '');
    getProfileToggle()?.setAttribute('aria-expanded', 'false');
}

function toggleProfileMenu() {
    const menu = getProfileMenu();
    if (!menu) return;

    if (menu.hasAttribute('hidden')) {
        menu.removeAttribute('hidden');
        getProfileToggle()?.setAttribute('aria-expanded', 'true');
    } else {
        closeProfileMenu();
    }
}

function openSidebar() {
    const sidebar = getSidebar();
    if (!sidebar) return;
    sidebar.setAttribute('data-open', '');
    getBackdrop()?.removeAttribute('hidden');
    getOpenBtn()?.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
    const sidebar = getSidebar();
    if (!sidebar) return;
    sidebar.removeAttribute('data-open');
    getBackdrop()?.setAttribute('hidden', '');
    getOpenBtn()?.setAttribute('aria-expanded', 'false');
    closeProfileMenu();
}

LazyUI.on('click', '#lazy-sidebar-open', openSidebar);
LazyUI.on('click', '#lazy-sidebar-backdrop', closeSidebar);
LazyUI.on('click', '[data-lazy-sidebar-toggle]', toggleSidebarMode);
LazyUI.on('click', '[data-lazy-profile-toggle]', toggleProfileMenu);

function closeNavFlyout() {
    flyoutAnimControl?.stop?.();
    flyoutAnimControl = null;
    if (flyoutEl) {
        flyoutEl.remove();
        flyoutEl = null;
    }
    if (activeFlyoutGroup) {
        activeFlyoutGroup.querySelector(':scope > summary')?.removeAttribute('data-flyout-open');
        activeFlyoutGroup = null;
    }
}

function openNavFlyout(group, summary) {
    if (activeFlyoutGroup === group && flyoutEl) {
        closeNavFlyout();
        return;
    }

    closeNavFlyout();

    const subitems = group.querySelector('[data-lazy-nav-subitems]');
    if (!subitems) return;

    const links = Array.from(subitems.querySelectorAll('a[data-lazy-nav-item]'));
    if (links.length === 0) return;

    const labelText = group.querySelector(':scope > summary [data-lazy-nav-label]')?.textContent?.trim() || '';

    const panel = document.createElement('div');
    panel.id = 'lazy-sidebar-flyout';
    panel.className = 'lazy-dropdown-panel fixed z-50 w-52 rounded-xl bg-card p-1.5';
    panel.setAttribute('role', 'menu');

    if (labelText) {
        const header = document.createElement('div');
        header.className = 'px-2.5 py-1.5 text-xs font-medium text-muted';
        header.textContent = labelText;
        panel.appendChild(header);
    }

    const list = document.createElement('div');
    list.className = 'relative space-y-0.5';
    list.setAttribute('data-lazy-nav', '');
    links.forEach((link) => {
        const clone = link.cloneNode(true);
        clone.addEventListener('click', () => closeNavFlyout());
        list.appendChild(clone);
    });
    panel.appendChild(list);

    document.body.appendChild(panel);
    flyoutEl = panel;
    activeFlyoutGroup = group;
    summary.setAttribute('data-flyout-open', 'true');

    const rect = summary.getBoundingClientRect();
    const pad = 8;
    const panelHeight = panel.offsetHeight || 160;
    const left = Math.min(rect.right + 8, window.innerWidth - (panel.offsetWidth || 208) - pad);
    const top = Math.max(pad, Math.min(rect.top, window.innerHeight - panelHeight - pad));

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;

    if (!prefersReducedMotion()) {
        panel.style.transformOrigin = 'left top';
        flyoutAnimControl = animate(
            panel,
            { opacity: [0, 1], x: [-6, 0], scale: [0.96, 1] },
            { type: 'spring', stiffness: 450, damping: 24, mass: 0.55 },
        );
    }
}

LazyUI.on('click', 'details[data-lazy-nav-group] > summary', (summary, event) => {
    if (getSidebarMode() === 'minimal' && window.matchMedia('(min-width: 1024px)').matches) {
        event.preventDefault();
        const group = summary.closest('details[data-lazy-nav-group]');
        if (group) {
            openNavFlyout(group, summary);
        }
    }
});

LazyUI.on('click', '[data-lazy-sheet-open]', () => {
    closeNavFlyout();
    closeProfileMenu();
    closeSidebar();
});

LazyUI.on('click', null, (target) => {
    if (flyoutEl && target instanceof Element && !target.closest('#lazy-sidebar-flyout') && !target.closest('details[data-lazy-nav-group] > summary')) {
        closeNavFlyout();
    }
    const menu = getProfileMenu();
    if (menu && !menu.hasAttribute('hidden') && target instanceof Element && !target.closest('[data-lazy-profile]')) {
        closeProfileMenu();
    }
});

LazyUI.on('keydown', null, (_, event) => {
    if (event.ctrlKey && event.key.toLowerCase() === 'b' && window.matchMedia('(min-width: 1024px)').matches) {
        const tag = event.target?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !event.target?.isContentEditable) {
            event.preventDefault();
            toggleSidebarMode();
            return;
        }
    }

    if (event.key !== 'Escape') return;

    if (flyoutEl) {
        closeNavFlyout();
        return;
    }

    const menu = getProfileMenu();
    if (menu && !menu.hasAttribute('hidden')) {
        closeProfileMenu();
        return;
    }

    if (getSidebar()?.hasAttribute('data-open')) {
        closeSidebar();
    }
});

window.addEventListener('resize', closeNavFlyout);
document.addEventListener('scroll', closeNavFlyout, true);

window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
    if (event.matches) {
        closeSidebar();
    }
});

function syncActiveNav(targetPath = window.location.pathname, syncGroups = true) {
    const sidebar = getSidebar();
    if (!sidebar) return;

    const currentPath = targetPath.replace(/\/+$/, '') || '/';
    const activeGroups = new Set();

    sidebar.querySelectorAll('a[data-lazy-nav-item][href]').forEach((link) => {
        const rawHref = link.getAttribute('href') || '';
        if (!rawHref || rawHref.startsWith('#') || link.getAttribute('aria-disabled') === 'true') {
            return;
        }

        let linkPath = '';
        try {
            linkPath = new URL(link.href, window.location.origin).pathname.replace(/\/+$/, '') || '/';
        } catch {
            return;
        }

        const isActive = linkPath === currentPath;
        const icon = link.querySelector('[data-lazy-nav-icon]');

        if (isActive) {
            link.setAttribute('aria-current', 'page');
            link.classList.add('bg-elevated', 'font-medium', 'text-primary');
            link.classList.remove('text-secondary', 'hover:text-primary');
            icon?.classList.add('text-primary');
            icon?.classList.remove('text-secondary');

            let group = link.closest('details[data-lazy-nav-group]');
            while (group) {
                activeGroups.add(group);
                group = group.parentElement?.closest('details[data-lazy-nav-group]') || null;
            }
        } else {
            link.removeAttribute('aria-current');
            link.classList.remove('bg-elevated', 'font-medium', 'text-primary');
            link.classList.add('text-secondary', 'hover:text-primary');
            icon?.classList.remove('text-primary');
            icon?.classList.add('text-secondary');
        }
    });

    if (syncGroups) {
        sidebar.querySelectorAll('details[data-lazy-nav-group]').forEach((group) => {
            group.open = activeGroups.has(group);
        });
    }
}

function restoreSidebarScroll() {
    const scroller = getSidebarScroller();
    if (!scroller) return;
    scroller.scrollTop = savedSidebarScrollTop;
}

LazyUI.onNavigate(() => {
    ++sidebarAnimToken;
    sidebarWidthAnim?.stop?.();
    sidebarWidthAnim = null;
    const sidebar = getSidebar();
    if (sidebar) {
        sidebar.style.width = '';
        sidebar.style.overflowX = '';
    }
    const scroller = getSidebarScroller();
    savedSidebarScrollTop = scroller ? scroller.scrollTop : 0;
    closeProfileMenu();
    closeSidebar();
});

document.addEventListener('livewire:navigate', (event) => {
    isWireNavigating = true;
    const scroller = getSidebarScroller();
    savedSidebarScrollTop = scroller ? scroller.scrollTop : 0;

    const nextUrl = event.detail?.url;
    if (nextUrl instanceof URL) {
        syncActiveNav(nextUrl.pathname, false);
        restoreSidebarScroll();
    }
});

document.addEventListener('livewire:navigating', () => {
    closeNavFlyout();
    isWireNavigating = true;
});

document.addEventListener('livewire:navigated', () => {
    setSidebarMode(getSidebarMode(), false);
    syncActiveNav(window.location.pathname, false);
    restoreSidebarScroll();

    if (isWireNavigating && !prefersReducedMotion()) {
        isWireNavigating = false;
        const main = document.querySelector('.lazy-main') || document.querySelector('main');
        const targets = main
            ? Array.from(main.children).filter((el) => el.tagName !== 'HEADER' && el.tagName !== 'NAV')
            : [];
        if (targets.length > 0) {
            pageAnimControl?.stop?.();
            targets.forEach((el) => {
                el.style.opacity = '0';
            });
            pageAnimControl = animate(
                targets,
                { opacity: [0, 1], y: [10, 0] },
                { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
            );
            pageAnimControl.then(() => {
                targets.forEach((el) => {
                    el.style.opacity = '';
                    el.style.transform = '';
                });
            });
        }
    } else {
        isWireNavigating = false;
    }

    requestAnimationFrame(() => {
        restoreSidebarScroll();
        syncActiveNav(window.location.pathname, true);
    });
});

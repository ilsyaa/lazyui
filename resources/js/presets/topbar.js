// Layout JS for topbar preset (Single-source desktop/mobile nav + Priority+ overflow + Full-height mobile dropdown)
import { animate, LazyUI, prefersReducedMotion } from '../core/index.js';

const getHeader = () => document.querySelector('[data-lazy-topbar-header]');
const getToggleBtn = () => document.getElementById('lazy-topbar-toggle');
const getPanel = () => document.getElementById('lazy-topbar-panel');
const getMenu = () => document.getElementById('lazy-topbar-menu');
const getDesktopNav = () => document.querySelector('[data-lazy-topbar-nav]');

let topbarObserver = null;
let panelAnim = null;
let panelAnimToken = 0;

function syncToggleIcons(isOpen) {
    const btn = getToggleBtn();
    if (!btn) return;
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    btn.querySelector('[data-topbar-icon-open]')?.classList.toggle('hidden', isOpen);
    btn.querySelector('[data-topbar-icon-close]')?.classList.toggle('hidden', !isOpen);
}

function syncPanelPosition() {
    const panel = getPanel();
    if (!panel) return;
    const headerBottom = getHeader()?.getBoundingClientRect().bottom ?? 56;
    const topPx = Math.max(0, Math.round(headerBottom));
    panel.style.top = `${topPx}px`;
    panel.style.height = `calc(100dvh - ${topPx}px)`;
}

function animateMobileRows() {
    const menu = getMenu();
    if (!menu || !window.LazyMotion?.stagger) return;

    const rows = Array.from(menu.children).filter((child) => !child.hasAttribute('data-lazy-nav-indicator'));
    if (rows.length === 0) return;

    window.LazyMotion.stagger(rows, 'fade-up', {
        distance: 6,
        duration: 0.18,
        step: 0.018,
        delay: 0.03,
        ease: 'outQuart',
    });
}

function openMobilePanel() {
    const panel = getPanel();
    if (!panel) return;

    const token = ++panelAnimToken;
    panelAnim?.stop?.();
    panelAnim = null;

    syncPanelPosition();
    panel.removeAttribute('hidden');
    syncToggleIcons(true);
    LazyUI.scrollLock.lock(panel);

    if (prefersReducedMotion()) {
        panel.style.opacity = '';
        panel.style.transform = '';
        return;
    }

    panelAnim = animate(
        panel,
        { opacity: [0, 1], y: [-12, 0] },
        { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
    );
    panelAnim.then(() => {
        if (token !== panelAnimToken) return;
        panel.style.opacity = '';
        panel.style.transform = '';
        panelAnim = null;
    });

    requestAnimationFrame(animateMobileRows);
}

function closeMobilePanel(immediate = false) {
    const panel = getPanel();
    if (!panel) return;

    const token = ++panelAnimToken;
    panelAnim?.stop?.();
    panelAnim = null;
    syncToggleIcons(false);

    const finalize = () => {
        if (token !== panelAnimToken) return;
        panel.setAttribute('hidden', '');
        panel.style.opacity = '';
        panel.style.transform = '';
        panel.style.top = '';
        panel.style.height = '';
        LazyUI.scrollLock.unlock(panel);
    };

    if (panel.hasAttribute('hidden') || immediate || prefersReducedMotion()) {
        finalize();
        return;
    }

    panelAnim = animate(
        panel,
        { opacity: [1, 0], y: [0, -10] },
        { duration: 0.16, ease: [0.4, 0, 1, 1] },
    );
    panelAnim.then(() => {
        panelAnim = null;
        finalize();
    });
}

function toggleMobilePanel() {
    const panel = getPanel();
    if (!panel) return;

    if (panel.hasAttribute('hidden') || panel.dataset.closing === 'true') {
        openMobilePanel();
    } else {
        closeMobilePanel();
    }
}

function parseDropdownPanel(panel) {
    if (!panel) return [];
    const container = panel.querySelector(':scope > [data-lazy-scroll]') || panel;
    const entries = [];

    Array.from(container.children).forEach((child) => {
        if (child.matches('a[data-lazy-dropdown-item]')) {
            const label = child.querySelector('.block.truncate')?.textContent?.trim() || child.textContent.trim();
            entries.push({
                type: 'link',
                href: child.getAttribute('href') || '#',
                label,
                navigate: child.hasAttribute('wire:navigate'),
                active: child.getAttribute('aria-current') === 'page',
                disabled: child.getAttribute('aria-disabled') === 'true',
                iconHtml: '',
                badgeHtml: '',
            });
            return;
        }

        if (child.matches('[data-lazy-dropdown-submenu]')) {
            const subTrigger = child.querySelector('[data-lazy-dropdown-subtrigger]');
            const subLabel =
                subTrigger?.querySelector('.flex-1')?.textContent?.trim() ||
                subTrigger?.textContent?.trim() ||
                '';
            const subChildren = parseDropdownPanel(child.querySelector('[data-lazy-dropdown-subpanel]'));
            if (subLabel && subChildren.length > 0) {
                entries.push({
                    type: 'group',
                    label: subLabel,
                    iconHtml: '',
                    children: subChildren,
                });
            }
        }
    });

    return entries;
}

function parseTopbarItem(el) {
    if (el.matches('a[data-lazy-nav-item]') || el.tagName === 'A') {
        const label = el.querySelector('[data-lazy-nav-label]')?.textContent?.trim() || el.textContent.trim();
        return {
            type: 'link',
            href: el.getAttribute('href') || '#',
            label,
            navigate: el.hasAttribute('wire:navigate'),
            active: el.getAttribute('aria-current') === 'page',
            disabled: el.getAttribute('aria-disabled') === 'true',
            iconHtml: el.querySelector('[data-lazy-nav-icon]')?.innerHTML || '',
            badgeHtml: el.querySelector('[data-lazy-nav-badge]')?.innerHTML || '',
        };
    }

    const triggerWrap = el.querySelector('[data-lazy-dropdown-trigger]');
    const triggerItem = triggerWrap?.querySelector('[data-lazy-nav-item]');
    const label =
        triggerItem?.querySelector('[data-lazy-nav-label]')?.textContent?.trim() ||
        triggerWrap?.textContent?.trim() ||
        '';
    const children = parseDropdownPanel(el.querySelector('[data-lazy-dropdown-panel]'));

    if (!label || children.length === 0) return null;

    return {
        type: 'group',
        label,
        iconHtml: triggerItem?.querySelector('[data-lazy-nav-icon]')?.innerHTML || '',
        children,
    };
}

function getTopbarItems(nav) {
    if (!nav) return [];
    const moreEl = nav.querySelector('[data-topbar-more]');
    return Array.from(nav.children)
        .filter((el) => el !== moreEl && !el.hasAttribute('data-lazy-nav-indicator'))
        .map((el) => ({ el, item: parseTopbarItem(el) }))
        .filter((entry) => entry.item !== null);
}

function hasActiveDescendant(node) {
    if (node.type === 'link') return Boolean(node.active);
    return Array.isArray(node.children) && node.children.some(hasActiveDescendant);
}

function createOverflowLink(entry) {
    const link = document.createElement('a');
    link.href = entry.href || '#';
    if (entry.navigate) link.setAttribute('wire:navigate', '');
    link.className = 'lazy-dropdown-item flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-primary transition-colors duration-100 hover:bg-elevated/75';
    link.textContent = entry.label;

    return link;
}

function appendOverflowEntries(container, entries) {
    entries.forEach((entry) => {
        if (entry.type === 'link') {
            container.appendChild(createOverflowLink(entry));
            return;
        }

        const groupLabel = document.createElement('div');
        groupLabel.className = 'px-2 pt-2 pb-1 text-[11px] font-medium text-muted';
        groupLabel.textContent = entry.label;
        container.appendChild(groupLabel);

        appendOverflowEntries(container, entry.children);
    });
}

function createMobileLink(entry) {
    const link = document.createElement('a');
    link.setAttribute('data-lazy-nav-item', '');
    link.title = entry.label;

    if (entry.disabled) {
        link.setAttribute('aria-disabled', 'true');
        link.setAttribute('tabindex', '-1');
    } else {
        link.href = entry.href || '#';
        if (entry.navigate) link.setAttribute('wire:navigate', '');
        if (entry.active) link.setAttribute('aria-current', 'page');
    }

    const stateClass = entry.disabled
        ? 'pointer-events-none opacity-55 select-none text-muted'
        : entry.active
            ? 'bg-elevated font-medium text-primary'
            : 'text-secondary hover:text-primary';

    link.className = `lazy-nav-item relative z-10 flex min-h-9 items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${stateClass}`;

    const left = document.createElement('span');
    left.className = 'flex min-w-0 items-center gap-2.5';

    if (entry.iconHtml) {
        const iconWrap = document.createElement('span');
        iconWrap.setAttribute('data-lazy-nav-icon', '');
        iconWrap.className = `inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-full ${entry.active ? 'text-primary' : 'text-secondary'}`;
        iconWrap.innerHTML = entry.iconHtml;
        left.appendChild(iconWrap);
    }

    const labelEl = document.createElement('span');
    labelEl.setAttribute('data-lazy-nav-label', '');
    labelEl.className = 'truncate';
    labelEl.textContent = entry.label;
    left.appendChild(labelEl);
    link.appendChild(left);

    if (entry.badgeHtml) {
        const badgeWrap = document.createElement('span');
        badgeWrap.setAttribute('data-lazy-nav-badge', '');
        badgeWrap.className = 'flex shrink-0 items-center gap-1.5';
        badgeWrap.innerHTML = entry.badgeHtml;
        link.appendChild(badgeWrap);
    } else if (entry.active && !entry.disabled) {
        const activeDot = document.createElement('span');
        activeDot.setAttribute('aria-hidden', 'true');
        activeDot.className = 'size-1.5 shrink-0 rounded-full bg-accent';
        link.appendChild(activeDot);
    }

    return link;
}

function createMobileGroup(entry) {
    const details = document.createElement('details');
    details.setAttribute('data-lazy-nav-group', '');
    details.className = 'lazy-nav-collapse group/nav-group';
    if (hasActiveDescendant(entry)) {
        details.open = true;
    }

    const summary = document.createElement('summary');
    summary.setAttribute('data-lazy-nav-summary', '');
    summary.title = entry.label;
    summary.className = 'relative z-10 flex min-h-9 cursor-pointer list-none items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm text-secondary transition-colors select-none hover:text-primary';

    const left = document.createElement('span');
    left.className = 'flex min-w-0 items-center gap-2.5';

    if (entry.iconHtml) {
        const iconWrap = document.createElement('span');
        iconWrap.className = 'inline-flex size-4 shrink-0 items-center justify-center text-secondary group-hover/nav-group:text-primary [&>svg]:size-full';
        iconWrap.innerHTML = entry.iconHtml;
        left.appendChild(iconWrap);
    }

    const labelEl = document.createElement('span');
    labelEl.setAttribute('data-lazy-nav-label', '');
    labelEl.className = 'truncate font-medium';
    labelEl.textContent = entry.label;
    left.appendChild(labelEl);
    summary.appendChild(left);

    const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevron.setAttribute('data-lazy-nav-chevron', '');
    chevron.setAttribute('viewBox', '0 0 24 24');
    chevron.setAttribute('fill', 'none');
    chevron.setAttribute('stroke', 'currentColor');
    chevron.setAttribute('stroke-width', '1.5');
    chevron.setAttribute('stroke-linecap', 'round');
    chevron.setAttribute('stroke-linejoin', 'round');
    chevron.setAttribute('aria-hidden', 'true');
    chevron.setAttribute('class', 'size-3.5 shrink-0 text-secondary/75 transition-transform duration-200 -rotate-90 group-hover/nav-group:text-primary group-open/nav-group:rotate-0 motion-reduce:transition-none');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M19 9L12 15L5 9');
    chevron.appendChild(path);
    summary.appendChild(chevron);

    details.appendChild(summary);

    const subitems = document.createElement('div');
    subitems.setAttribute('data-lazy-nav-subitems', '');
    subitems.className = 'mt-1 ml-3.5 space-y-0.5 border-l border-subtle/70 pl-3';

    entry.children.forEach((child) => {
        subitems.appendChild(child.type === 'group' ? createMobileGroup(child) : createMobileLink(child));
    });

    details.appendChild(subitems);

    return details;
}

function buildMobileTopbarMenu() {
    const nav = getDesktopNav();
    const menu = getMenu();
    if (!nav || !menu) return;

    Array.from(menu.children).forEach((child) => {
        if (!child.hasAttribute('data-lazy-nav-indicator')) {
            child.remove();
        }
    });

    const fragment = document.createDocumentFragment();
    getTopbarItems(nav).forEach(({ item }) => {
        fragment.appendChild(item.type === 'group' ? createMobileGroup(item) : createMobileLink(item));
    });

    menu.appendChild(fragment);
}

function layoutTopbarNav() {
    if (window.innerWidth >= 1024) {
        closeMobilePanel(true);
    } else if (getPanel() && !getPanel().hasAttribute('hidden')) {
        syncPanelPosition();
    }

    const nav = getDesktopNav();
    if (!nav) return;

    const moreEl = nav.querySelector('[data-topbar-more]');
    const moreList = moreEl?.querySelector('[data-topbar-more-list]');
    if (!moreEl || !moreList) return;

    const entries = getTopbarItems(nav);
    entries.forEach(({ el }) => el.removeAttribute('hidden'));
    moreEl.setAttribute('hidden', '');
    moreList.innerHTML = '';

    const available = nav.clientWidth;
    if (available <= 0) return;

    const gap = 4;
    let total = 0;
    entries.forEach(({ el }, idx) => {
        total += Math.ceil(el.getBoundingClientRect().width) + (idx > 0 ? gap : 0);
    });

    if (total <= available) return;

    moreEl.removeAttribute('hidden');
    const reserve = Math.ceil(moreEl.getBoundingClientRect().width) || 80;
    const maxVisible = available - reserve - gap;

    let used = 0;
    const overflowed = [];

    entries.forEach(({ el, item }, idx) => {
        const width = Math.ceil(el.getBoundingClientRect().width) + (idx > 0 ? gap : 0);
        if (used + width <= maxVisible && overflowed.length === 0) {
            used += width;
        } else {
            el.setAttribute('hidden', '');
            overflowed.push(item);
        }
    });

    if (overflowed.length === 0) {
        moreEl.setAttribute('hidden', '');
        return;
    }

    appendOverflowEntries(moreList, overflowed);
}

function observeTopbarNav() {
    topbarObserver?.disconnect();
    topbarObserver = null;

    const nav = getDesktopNav();
    if (!nav) return;

    topbarObserver = new ResizeObserver(() => layoutTopbarNav());
    topbarObserver.observe(nav);
}

function initTopbar() {
    buildMobileTopbarMenu();
    observeTopbarNav();
    requestAnimationFrame(layoutTopbarNav);
}

if (!window.__lazyTopbarInit) {
    window.__lazyTopbarInit = true;

    LazyUI.on('click', '#lazy-topbar-toggle', toggleMobilePanel);

    LazyUI.on('click', '[data-lazy-topbar-close], #lazy-topbar-menu a[data-lazy-nav-item]', () => {
        closeMobilePanel();
    });

    LazyUI.on('keydown', null, (_target, event) => {
        if (event.key === 'Escape' && getPanel() && !getPanel().hasAttribute('hidden')) {
            closeMobilePanel();
        }
    });

    window.addEventListener('resize', layoutTopbarNav);
    document.addEventListener('livewire:navigated', initTopbar);

    LazyUI.onNavigate(() => {
        closeMobilePanel(true);
        topbarObserver?.disconnect();
        topbarObserver = null;
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTopbar, { once: true });
    } else {
        initTopbar();
    }

    document.fonts?.ready?.then(layoutTopbarNav);
}

// Layout JS for topbar preset (Centralized LazyUI.on + wire:navigate safe)
import { LazyUI } from '../core/index.js';

const getToggleBtn = () => document.getElementById('lazy-topbar-toggle');
const getMenu = () => document.getElementById('lazy-topbar-menu');
let topbarObserver = null;

function closeTopbarMenu() {
    const menu = getMenu();
    if (!menu) return;
    menu.setAttribute('hidden', '');
    getToggleBtn()?.setAttribute('aria-expanded', 'false');
}

function createOverflowLink(href, label) {
    const link = document.createElement('a');
    link.href = href || '#';
    link.className = 'lazy-dropdown-item flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-primary transition-colors duration-100 hover:bg-elevated/75';
    link.textContent = label;

    return link;
}

function layoutTopbarNav() {
    const nav = document.querySelector('[data-lazy-topbar-nav]');
    if (!nav) return;

    const moreEl = nav.querySelector('[data-topbar-more]');
    const moreList = moreEl?.querySelector('[data-topbar-more-list]');
    if (!moreEl || !moreList) return;

    const items = Array.from(nav.children).filter(
        (el) => el !== moreEl && !el.hasAttribute('data-lazy-nav-indicator'),
    );
    items.forEach((el) => el.removeAttribute('hidden'));
    moreEl.setAttribute('hidden', '');
    moreList.innerHTML = '';

    const available = nav.clientWidth;
    if (available <= 0) return;

    const gap = 4;
    let total = 0;
    items.forEach((el, idx) => {
        total += Math.ceil(el.getBoundingClientRect().width) + (idx > 0 ? gap : 0);
    });

    if (total <= available) return;

    moreEl.removeAttribute('hidden');
    const reserve = Math.ceil(moreEl.getBoundingClientRect().width) || 80;
    const maxVisible = available - reserve - gap;

    let used = 0;
    const overflowed = [];

    items.forEach((el, idx) => {
        const width = Math.ceil(el.getBoundingClientRect().width) + (idx > 0 ? gap : 0);
        if (used + width <= maxVisible && overflowed.length === 0) {
            used += width;
        } else {
            el.setAttribute('hidden', '');
            overflowed.push(el);
        }
    });

    if (overflowed.length === 0) {
        moreEl.setAttribute('hidden', '');
        return;
    }

    overflowed.forEach((el) => {
        if (el.tagName === 'A') {
            moreList.appendChild(createOverflowLink(el.getAttribute('href'), el.textContent.trim()));
            return;
        }

        const triggerLabel = el.querySelector('[data-lazy-dropdown-trigger]')?.textContent?.trim();
        const panelLinks = Array.from(el.querySelectorAll('[data-lazy-dropdown-panel] a'));
        if (triggerLabel && panelLinks.length > 0) {
            const groupLabel = document.createElement('div');
            groupLabel.className = 'px-2 pt-2 pb-1 text-[11px] font-medium text-muted';
            groupLabel.textContent = triggerLabel;
            moreList.appendChild(groupLabel);

            panelLinks.forEach((subLink) => {
                moreList.appendChild(createOverflowLink(subLink.getAttribute('href'), subLink.textContent.trim()));
            });
        }
    });
}

function observeTopbarNav() {
    topbarObserver?.disconnect();
    topbarObserver = null;

    const nav = document.querySelector('[data-lazy-topbar-nav]');
    if (!nav) return;

    topbarObserver = new ResizeObserver(() => layoutTopbarNav());
    topbarObserver.observe(nav);
}

function initTopbar() {
    observeTopbarNav();
    requestAnimationFrame(layoutTopbarNav);
}

if (!window.__lazyTopbarInit) {
    window.__lazyTopbarInit = true;

    LazyUI.on('click', '#lazy-topbar-toggle', () => {
        const menu = getMenu();
        if (!menu) return;

        if (menu.hasAttribute('hidden')) {
            menu.removeAttribute('hidden');
            getToggleBtn()?.setAttribute('aria-expanded', 'true');
        } else {
            closeTopbarMenu();
        }
    });

    window.addEventListener('resize', layoutTopbarNav);
    document.addEventListener('livewire:navigated', initTopbar);

    LazyUI.onNavigate(() => {
        closeTopbarMenu();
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

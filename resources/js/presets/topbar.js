// Layout JS for topbar preset (Centralized LazyUI.on + wire:navigate safe)
import { LazyUI } from '../core/index.js';

const getToggleBtn = () => document.getElementById('lazy-topbar-toggle');
const getMenu = () => document.getElementById('lazy-topbar-menu');

function closeTopbarMenu() {
    const menu = getMenu();
    if (!menu) return;
    menu.setAttribute('hidden', '');
    getToggleBtn()?.setAttribute('aria-expanded', 'false');
}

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

LazyUI.onNavigate(closeTopbarMenu);

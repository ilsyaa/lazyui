// LazyUI Scroll Lock (Idempotent Set-based lock with scrollbar width compensation)
import { onNavigate } from './navigate.js';

const activeLocks = new Set();
let savedHtmlOverflow = '';
let savedBodyPaddingRight = '';
let savedMainEl = null;
let savedMainPaddingRight = '';

function applyLock() {
    const html = document.documentElement;
    const body = document.body;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    const mainEl = document.querySelector('main');
    const mainScrollbarWidth = mainEl ? mainEl.offsetWidth - mainEl.clientWidth : 0;

    savedHtmlOverflow = html.style.overflow;
    savedBodyPaddingRight = body.style.paddingRight;
    savedMainEl = mainEl;
    savedMainPaddingRight = mainEl ? mainEl.style.paddingRight : '';

    html.style.overflow = 'hidden';
    html.setAttribute('data-lazy-scroll-locked', '');

    if (scrollbarWidth > 0) {
        const computedPadding = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
    }

    if (mainEl && mainScrollbarWidth > 0) {
        const computedMainPadding = parseFloat(window.getComputedStyle(mainEl).paddingRight) || 0;
        mainEl.style.paddingRight = `${computedMainPadding + mainScrollbarWidth}px`;
    }
}

function releaseLock() {
    const html = document.documentElement;
    const body = document.body;

    html.style.overflow = savedHtmlOverflow;
    html.removeAttribute('data-lazy-scroll-locked');
    body.style.paddingRight = savedBodyPaddingRight;

    if (savedMainEl) {
        savedMainEl.style.paddingRight = savedMainPaddingRight;
        savedMainEl = null;
        savedMainPaddingRight = '';
    }
}

export const scrollLock = {
    lock(owner) {
        const wasEmpty = activeLocks.size === 0;
        activeLocks.add(owner);
        if (wasEmpty) {
            applyLock();
        }
    },

    unlock(owner) {
        if (!activeLocks.delete(owner)) return;
        if (activeLocks.size === 0) {
            releaseLock();
        }
    },

    reset() {
        if (activeLocks.size === 0) return;
        activeLocks.clear();
        releaseLock();
    },

    isLocked() {
        return activeLocks.size > 0;
    },
};

onNavigate(() => {
    scrollLock.reset();
});

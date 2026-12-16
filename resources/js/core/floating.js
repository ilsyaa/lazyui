// LazyUI Core Floating Layer Manager (Native Popover Top-Layer + Ancestor Clip Escape + Nested Close)
import { onNavigate } from './navigate.js';

const SUPPORTS_POPOVER =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

// Active dismissible floating panels in open order: Map<HTMLElement, { onClose: ((immediate?: boolean) => void) | null }>
const openPanels = new Map();

function safeShowPopover(panel) {
    if (!SUPPORTS_POPOVER || !panel?.isConnected) return;
    if (panel.getAttribute('popover') !== 'manual') {
        panel.setAttribute('popover', 'manual');
    }
    try {
        if (!panel.matches(':popover-open')) {
            panel.showPopover();
        }
    } catch {
        // Ignore if detached or ineligible for top-layer promotion
    }
}

function safeHidePopover(panel) {
    if (!SUPPORTS_POPOVER || !panel) return;
    try {
        if (panel.matches(':popover-open')) {
            panel.hidePopover();
        }
    } catch {
        // Ignore if already hidden or detached
    }
}

export const floating = {
    supportsPopover: SUPPORTS_POPOVER,

    /**
     * Promote a floating panel into the browser's Top Layer via native `popover="manual"`,
     * escaping ancestor `overflow`, `contain`, `transform`, and painting above modal `<dialog>` / `<sheet>`.
     */
    promote(panel, { onClose = null, dismissible = true } = {}) {
        if (!panel) return;
        panel.setAttribute('data-lazy-floating', '');

        if (dismissible) {
            panel.setAttribute('data-floating-open', 'true');
            openPanels.delete(panel);
            openPanels.set(panel, { onClose });
        }

        safeShowPopover(panel);
    },

    /**
     * Re-promote an already-open top-layer container (e.g. toasts) so it paints above
     * any modal `<dialog>` opened after it.
     */
    bringToTop(panel) {
        if (!panel) return;
        panel.setAttribute('data-lazy-floating', '');
        if (!SUPPORTS_POPOVER || !panel.isConnected) return;
        if (panel.getAttribute('popover') !== 'manual') {
            panel.setAttribute('popover', 'manual');
        }
        try {
            if (panel.matches(':popover-open')) {
                panel.hidePopover();
            }
            panel.showPopover();
        } catch {
            // Ignore edge cases
        }
    },

    /**
     * Mark a panel as closing immediately (before exit animation finishes) so Escape / stack checks
     * update right away while keeping the panel in the Top Layer during exit motion.
     */
    markClosing(panel) {
        if (!panel) return;
        panel.removeAttribute('data-floating-open');
        openPanels.delete(panel);
    },

    /**
     * Demote a panel from the Top Layer once hidden or exit animation completes.
     */
    demote(panel) {
        if (!panel) return;
        panel.removeAttribute('data-floating-open');
        openPanels.delete(panel);
        safeHidePopover(panel);
    },

    /**
     * Check whether any dismissible floating panel is currently open
     * (optionally scoped to descendants of `container`, excluding `exclude`).
     */
    hasOpen(container = null, exclude = null) {
        for (const panel of [...openPanels.keys()]) {
            if (!panel.isConnected) {
                openPanels.delete(panel);
                continue;
            }
            if (exclude && panel === exclude) continue;
            if (!container || container.contains(panel)) {
                return true;
            }
        }
        return false;
    },

    /**
     * Close the most recently opened dismissible floating panel (optionally scoped to `container`).
     * Returns true if a panel was closed.
     */
    closeTop(container = null, exclude = null) {
        const entries = [...openPanels.entries()].reverse();
        for (const [panel, meta] of entries) {
            if (!panel.isConnected) {
                openPanels.delete(panel);
                continue;
            }
            if (exclude && panel === exclude) continue;
            if (!container || container.contains(panel)) {
                if (typeof meta.onClose === 'function') {
                    meta.onClose(false);
                } else {
                    this.demote(panel);
                }
                return true;
            }
        }
        return false;
    },

    /**
     * Immediately close all open floating panels inside `container`
     * (e.g. when a Dialog, Sheet, or parent Popover closes).
     */
    closeIn(container) {
        if (!container) return;
        const entries = [...openPanels.entries()].reverse();
        for (const [panel, meta] of entries) {
            if (!panel.isConnected) {
                openPanels.delete(panel);
                continue;
            }
            if (container.contains(panel) && panel !== container) {
                if (typeof meta.onClose === 'function') {
                    meta.onClose(true);
                } else {
                    this.demote(panel);
                }
            }
        }
    },
};

onNavigate(() => {
    for (const [panel, meta] of [...openPanels.entries()].reverse()) {
        if (typeof meta.onClose === 'function') {
            meta.onClose(true);
        } else {
            floating.demote(panel);
        }
    }
    openPanels.clear();
});

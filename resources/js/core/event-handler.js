// LazyUI Central Event Dispatcher (1 listener per event type on document)

const delegatedListeners = new Map();

function ensureDocumentListener(eventType) {
    if (delegatedListeners.has(eventType)) {
        return delegatedListeners.get(eventType);
    }

    const entries = [];
    delegatedListeners.set(eventType, entries);

    document.addEventListener(eventType, (event) => {
        for (const entry of entries) {
            if (!entry.selector) {
                entry.handler(event.target, event);
                continue;
            }

            if (event.target instanceof Element) {
                const matched = event.target.closest(entry.selector);
                if (matched) {
                    entry.handler(matched, event);
                }
            }
        }
    });

    return entries;
}

/**
 * Register a delegated event handler on document.
 * Pass selector = null to receive all events of eventType.
 */
export function on(eventType, selector, handler) {
    const entries = ensureDocumentListener(eventType);
    const entry = { selector, handler };
    entries.push(entry);

    return () => {
        const index = entries.indexOf(entry);
        if (index !== -1) {
            entries.splice(index, 1);
        }
    };
}

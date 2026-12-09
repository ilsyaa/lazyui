// LazyUI BaseComponent (WeakMap instance store, CustomEvent emitter, scoped .on/.off, dispose)

const instanceStore = new WeakMap();

export class LazyBaseComponent {
    static DATA_KEY = 'lazy.component';
    static EVENT_PREFIX = '';

    constructor(element) {
        this.element = element;
        this._listeners = new Map();

        let map = instanceStore.get(element);
        if (!map) {
            map = new Map();
            instanceStore.set(element, map);
        }
        map.set(this.constructor.DATA_KEY, this);
    }

    static getInstance(element) {
        if (!element) return null;
        return instanceStore.get(element)?.get(this.DATA_KEY) ?? null;
    }

    static getOrCreateInstance(element) {
        if (!element) return null;
        return this.getInstance(element) ?? new this(element);
    }

    _resolveEventName(name) {
        const prefix = this.constructor.EVENT_PREFIX || '';
        if (!prefix || name.startsWith(prefix) || name.startsWith('lazy-')) {
            return name;
        }
        return `${prefix}${name}`;
    }

    on(event, handler) {
        if (!this.element || typeof handler !== 'function') {
            return () => {};
        }

        const eventName = this._resolveEventName(event);
        const wrapped = (e) => handler(e.detail, e);
        this.element.addEventListener(eventName, wrapped);

        let list = this._listeners.get(eventName);
        if (!list) {
            list = new Set();
            this._listeners.set(eventName, list);
        }
        list.add({ handler, wrapped });

        return () => this.off(event, handler);
    }

    off(event, handler) {
        if (!this.element || !this._listeners) return;

        const eventName = this._resolveEventName(event);
        const list = this._listeners.get(eventName);
        if (!list) return;

        for (const entry of Array.from(list)) {
            if (!handler || entry.handler === handler) {
                this.element.removeEventListener(eventName, entry.wrapped);
                list.delete(entry);
            }
        }

        if (list.size === 0) {
            this._listeners.delete(eventName);
        }
    }

    emit(name, detail = null) {
        return this.element.dispatchEvent(
            new CustomEvent(name, {
                bubbles: true,
                cancelable: true,
                detail,
            }),
        );
    }

    dispose() {
        if (this._listeners && this.element) {
            for (const [eventName, list] of this._listeners.entries()) {
                for (const entry of list) {
                    this.element.removeEventListener(eventName, entry.wrapped);
                }
            }
            this._listeners.clear();
        }

        const map = instanceStore.get(this.element);
        if (map) {
            map.delete(this.constructor.DATA_KEY);
            if (map.size === 0) {
                instanceStore.delete(this.element);
            }
        }
    }
}

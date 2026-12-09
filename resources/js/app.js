// LazyUI Core (Central Event Dispatcher + LazyBaseComponent + Navigate Hooks)
import './core/index.js';

// Auto-import published preset partials & component scripts
import.meta.glob('./presets/*.js', { eager: true });
import.meta.glob('./components/*.js', { eager: true });

// LazyUI Chart Component — Powered by ApexCharts (Adaptive Theme/Palette Sync & wire:navigate safe)
import ApexCharts from 'apexcharts';
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const chartInstances = new Map();
let colorProbeCanvas = null;

function resolveCssColor(varName, fallback = '#60a5fa') {
    const probe = document.createElement('span');
    probe.style.display = 'none';
    probe.style.color = `var(${varName})`;
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();

    if (!computed || computed === 'rgba(0, 0, 0, 0)') return fallback;

    // Convert any modern CSS color (oklch, color-mix, light-dark, rgb) into a clean hex/rgb string ApexCharts understands
    try {
        if (!colorProbeCanvas) {
            colorProbeCanvas = document.createElement('canvas');
            colorProbeCanvas.width = 1;
            colorProbeCanvas.height = 1;
        }
        const ctx = colorProbeCanvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return computed;
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000000';
        ctx.fillStyle = computed;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        if (a === 255) {
            return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
        }
        return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(2)})`;
    } catch {
        return computed;
    }
}

function getThemeTokens() {
    const htmlMode = document.documentElement.getAttribute('theme-mode');
    const isDark = htmlMode ? htmlMode === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    const fontFamily = getComputedStyle(document.body).fontFamily || 'Inter, ui-sans-serif, system-ui, sans-serif';

    return {
        isDark,
        fontFamily,
        palette: [
            resolveCssColor('--chart-1', '#3b82f6'),
            resolveCssColor('--chart-2', '#10b981'),
            resolveCssColor('--chart-3', '#f59e0b'),
            resolveCssColor('--chart-4', '#8b5cf6'),
            resolveCssColor('--chart-5', '#f43f5e'),
        ],
        textPrimary: resolveCssColor('--text-primary', isDark ? '#fafafa' : '#18181b'),
        textSecondary: resolveCssColor('--text-secondary', isDark ? '#d4d4d8' : '#52525b'),
        textMuted: resolveCssColor('--text-muted', isDark ? '#a1a1aa' : '#71717a'),
        borderSubtle: resolveCssColor('--border-subtle', isDark ? 'rgba(255,255,255,0.1)' : '#e4e4e7'),
        bgCard: resolveCssColor('--bg-card', isDark ? '#18181b' : '#ffffff'),
    };
}

function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(target, source) {
    const out = { ...target };
    if (!isPlainObject(source)) return out;
    for (const [k, v] of Object.entries(source)) {
        if (isPlainObject(v) && isPlainObject(out[k])) {
            out[k] = deepMerge(out[k], v);
        } else {
            out[k] = v;
        }
    }
    return out;
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatTooltipValue(val) {
    if (typeof val !== 'number' || Number.isNaN(val)) return escapeHtml(val);
    if (Math.abs(val) >= 1000) {
        const k = val / 1000;
        return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
    }
    return val.toLocaleString('en-US');
}

function buildCustomTooltip({ series, dataPointIndex, w }) {
    const categories = w.config?.xaxis?.categories?.length
        ? w.config.xaxis.categories
        : (w.globals.categoryLabels?.length ? w.globals.categoryLabels : []);
    const title = categories[dataPointIndex] ?? '';
    const colors = w.globals.colors || [];
    const names = w.globals.seriesNames || [];

    const rows = series
        .map((serie, idx) => {
            const val = serie?.[dataPointIndex];
            if (val === null || val === undefined) return '';
            const color = colors[idx] || '#3b82f6';
            const label = names[idx] || `Series ${idx + 1}`;
            return `<div class="lazy-chart-tooltip-row">
                <span class="lazy-chart-tooltip-left">
                    <span class="lazy-chart-tooltip-dot" style="background:${escapeHtml(color)}"></span>
                    <span class="lazy-chart-tooltip-label">${escapeHtml(label)}:</span>
                </span>
                <span class="lazy-chart-tooltip-val">${formatTooltipValue(val)}</span>
            </div>`;
        })
        .join('');

    const titleHtml = title !== '' ? `<div class="lazy-chart-tooltip-title">${escapeHtml(title)}</div>` : '';

    return `<div class="lazy-chart-tooltip">${titleHtml}<div class="lazy-chart-tooltip-body">${rows}</div></div>`;
}

function buildCustomCircularTooltip({ series, seriesIndex, w }) {
    const color = w.globals.colors?.[seriesIndex] || '#3b82f6';
    const label = w.globals.labels?.[seriesIndex] || `Item ${seriesIndex + 1}`;
    const val = series?.[seriesIndex];

    return `<div class="lazy-chart-tooltip">
        <div class="lazy-chart-tooltip-body">
            <div class="lazy-chart-tooltip-row">
                <span class="lazy-chart-tooltip-left">
                    <span class="lazy-chart-tooltip-dot" style="background:${escapeHtml(color)}"></span>
                    <span class="lazy-chart-tooltip-label">${escapeHtml(label)}:</span>
                </span>
                <span class="lazy-chart-tooltip-val">${formatTooltipValue(val)}</span>
            </div>
        </div>
    </div>`;
}

function buildApexOptions(cfg, tokens) {
    const type = cfg.type || 'area';
    const isCircular = ['donut', 'pie', 'radialBar', 'polarArea'].includes(type);
    const isRadar = type === 'radar';
    const isHorizontalBar = type === 'bar' && Boolean(cfg.horizontal);
    const colors = Array.isArray(cfg.colors) && cfg.colors.length > 0 ? cfg.colors : tokens.palette;

    let stroke;
    if (type === 'bar') {
        stroke = {
            show: true,
            width: cfg.stacked ? 0 : 4,
            colors: ['transparent'],
        };
    } else if (type === 'radialBar') {
        stroke = { lineCap: 'round' };
    } else if (type === 'pie' || type === 'polarArea') {
        stroke = { show: true, width: 2, colors: [tokens.bgCard] };
    } else if (type === 'donut') {
        stroke = { width: 0 };
    } else {
        stroke = {
            curve: cfg.curve || 'smooth',
            width: type === 'line' ? 2.5 : 2,
        };
    }

    let fill;
    if (type === 'area') {
        fill = {
            type: 'gradient',
            gradient: {
                shadeIntensity: 1,
                opacityFrom: tokens.isDark ? 0.32 : 0.22,
                opacityTo: 0.04,
                stops: [0, 95, 100],
            },
        };
    } else if (isRadar) {
        fill = { opacity: tokens.isDark ? 0.22 : 0.16 };
    } else if (type === 'polarArea') {
        fill = { opacity: tokens.isDark ? 0.8 : 0.85 };
    } else {
        fill = { opacity: 1 };
    }

    const base = {
        chart: {
            type,
            height: cfg.height ?? 280,
            stacked: Boolean(cfg.stacked),
            sparkline: { enabled: Boolean(cfg.sparkline) },
            toolbar: { show: Boolean(cfg.toolbar) },
            zoom: { enabled: false },
            background: 'transparent',
            fontFamily: tokens.fontFamily,
            animations: {
                enabled: !prefersReducedMotion(),
                easing: 'easeinout',
                speed: 700,
                animateGradually: {
                    enabled: true,
                    delay: 110,
                },
                dynamicAnimation: {
                    enabled: true,
                    speed: 380,
                },
            },
        },
        colors,
        series: cfg.series || [],
        theme: {
            mode: tokens.isDark ? 'dark' : 'light',
        },
        dataLabels: {
            enabled: false,
        },
        stroke,
        markers: isRadar
            ? {
                size: 3,
                strokeColors: tokens.bgCard,
                strokeWidth: 1.5,
                hover: { size: 5 },
            }
            : !isCircular && !cfg.sparkline
                ? {
                    size: 0,
                    strokeColors: '#ffffff',
                    strokeWidth: 2,
                    hover: { size: 5 },
                }
                : { size: 0 },
        fill,
        plotOptions: {
            bar: {
                horizontal: Boolean(cfg.horizontal),
                borderRadius: cfg.stacked ? 4 : 5,
                borderRadiusApplication: cfg.stacked ? 'end' : 'around',
                borderRadiusWhenStacked: 'last',
                columnWidth: '56%',
                barHeight: '62%',
            },
            pie: {
                donut: {
                    size: '66%',
                    labels: {
                        show: false,
                    },
                },
            },
            radialBar: {
                hollow: { size: '44%' },
                track: {
                    background: tokens.borderSubtle,
                    strokeWidth: '100%',
                },
                dataLabels: {
                    name: {
                        fontSize: '12px',
                        color: tokens.textSecondary,
                        offsetY: -4,
                    },
                    value: {
                        fontSize: '18px',
                        fontWeight: 600,
                        color: tokens.textPrimary,
                        offsetY: 4,
                    },
                },
            },
            polarArea: {
                rings: { strokeWidth: 1, strokeColor: tokens.borderSubtle },
                spokes: { strokeWidth: 1, connectorColors: tokens.borderSubtle },
            },
            radar: {
                polygons: {
                    strokeColors: tokens.borderSubtle,
                    connectorColors: tokens.borderSubtle,
                    fill: { colors: ['transparent'] },
                },
            },
        },
        grid: {
            show: !cfg.sparkline && !isCircular && !isRadar && cfg.grid !== false,
            borderColor: tokens.borderSubtle,
            strokeDashArray: 0,
            xaxis: { lines: { show: isHorizontalBar } },
            yaxis: { lines: { show: !isHorizontalBar } },
            padding: { top: 4, right: 8, bottom: 0, left: 8 },
        },
        legend: {
            show: !cfg.sparkline && cfg.legend !== false,
            position: 'bottom',
            horizontalAlign: 'center',
            fontSize: '12px',
            fontFamily: tokens.fontFamily,
            labels: { colors: tokens.textSecondary },
            markers: { size: 5, shape: 'circle', strokeWidth: 0, offsetX: -3 },
            itemMargin: { horizontal: 10, vertical: 6 },
        },
        tooltip: {
            enabled: type !== 'radialBar',
            theme: tokens.isDark ? 'dark' : 'light',
            fillSeriesColor: false,
            shared: !isCircular,
            intersect: false,
            custom: isCircular ? buildCustomCircularTooltip : buildCustomTooltip,
        },
    };

    if (isCircular) {
        if (Array.isArray(cfg.categories) && cfg.categories.length > 0) {
            base.labels = cfg.categories;
        }
        if (type === 'polarArea') {
            base.yaxis = { show: false };
        }
    } else {
        const categories = cfg.categories || [];
        base.xaxis = {
            categories,
            axisBorder: { show: false },
            axisTicks: { show: false },
            crosshairs: type === 'bar'
                ? {
                    opacity: 0.05,
                    fill: {
                        type: 'solid',
                        color: tokens.isDark ? '#ffffff' : '#0f172a',
                    },
                    stroke: { width: 0 },
                }
                : {
                    stroke: {
                        color: tokens.borderSubtle,
                        width: 1,
                        dashArray: 3,
                    },
                },
            labels: {
                style: {
                    colors: isRadar ? categories.map(() => tokens.textSecondary) : tokens.textMuted,
                    fontSize: '11px',
                    fontFamily: tokens.fontFamily,
                },
            },
        };
        base.yaxis = isRadar
            ? { show: false }
            : {
                labels: {
                    style: {
                        colors: tokens.textMuted,
                        fontSize: '11px',
                        fontFamily: tokens.fontFamily,
                    },
                },
            };
    }

    return deepMerge(base, cfg.options || {});
}

class ChartComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.chart';
    static EVENT_PREFIX = 'lazy-chart-';

    constructor(element) {
        super(element);
        this.canvas = element.querySelector('[data-lazy-chart-canvas]');
        this.config = this.parseConfig();
        this.chart = null;
        this.themeSignature = null;
        this.pendingFrame = null;

        if (this.canvas) {
            this.mount();
        }
    }

    parseConfig() {
        try {
            return JSON.parse(this.element.dataset.chartConfig || '{}');
        } catch {
            return {};
        }
    }

    mount() {
        this.destroy();

        const renderNow = () => {
            this.pendingFrame = null;
            if (!this.element.isConnected || this.chart) return;
            const tokens = getThemeTokens();
            this.themeSignature = JSON.stringify(tokens);
            const options = buildApexOptions(this.config, tokens);
            this.chart = new ApexCharts(this.canvas, options);
            this.chart.render();
            chartInstances.set(this.element, this);

            if (!prefersReducedMotion() && this.canvas) {
                this.enterAnim?.stop?.();
                this.enterAnim = animate(
                    this.canvas,
                    { opacity: [0, 1], y: [8, 0] },
                    { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                );
            }
        };

        const rect = this.element.getBoundingClientRect();
        const inViewportNow = rect.top < window.innerHeight && rect.bottom > 0;

        if (inViewportNow || !('IntersectionObserver' in window)) {
            this.pendingFrame = requestAnimationFrame(() => renderNow());
            return;
        }

        this.observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    this.observer?.disconnect();
                    this.observer = null;
                    this.pendingFrame = requestAnimationFrame(() => renderNow());
                }
            },
            { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
        );
        this.observer.observe(this.element);
    }

    refreshTheme() {
        if (!this.chart) return;
        const tokens = getThemeTokens();
        const signature = JSON.stringify(tokens);
        if (signature === this.themeSignature) return;
        this.themeSignature = signature;
        const options = buildApexOptions(this.config, tokens);
        this.chart.updateOptions(options, false, false, false);
    }

    update({ series, categories, options } = {}) {
        if (!this.chart) return;
        if (Array.isArray(series)) {
            this.config.series = series;
        }
        if (Array.isArray(categories)) {
            this.config.categories = categories;
        }
        if (isPlainObject(options)) {
            this.config.options = deepMerge(this.config.options || {}, options);
        }
        const tokens = getThemeTokens();
        this.themeSignature = JSON.stringify(tokens);
        const merged = buildApexOptions(this.config, tokens);
        this.chart.updateOptions(merged, true, true);
    }

    destroy() {
        if (this.pendingFrame !== null) {
            cancelAnimationFrame(this.pendingFrame);
            this.pendingFrame = null;
        }
        this.observer?.disconnect();
        this.observer = null;
        this.enterAnim?.stop?.();
        this.enterAnim = null;
        this.themeSignature = null;
        if (this.chart) {
            try {
                this.chart.destroy();
            } catch {
                // Ignore if already removed
            }
            this.chart = null;
        }
        chartInstances.delete(this.element);
    }
}

function initAllCharts(root = document) {
    root.querySelectorAll('[data-lazy-chart]').forEach((el) => {
        if (!ChartComponent.getInstance(el)) {
            new ChartComponent(el);
        }
    });
}

function destroyAllCharts() {
    Array.from(chartInstances.values()).forEach((instance) => {
        instance.destroy();
        instance.dispose();
    });
    chartInstances.clear();
}

function refreshAllChartThemes() {
    requestAnimationFrame(() => {
        chartInstances.forEach((instance) => instance.refreshTheme());
    });
}

function resolveChart(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-chart]') ?? (el.hasAttribute?.('data-lazy-chart') ? el : null);
    return root ? ChartComponent.getOrCreateInstance(root) : null;
}

const LazyChart = {
    get: resolveChart,
    init: initAllCharts,
};

window.LazyChart = LazyChart;

window.addEventListener('lazy-settings', refreshAllChartThemes);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refreshAllChartThemes);

LazyUI.onNavigate(destroyAllCharts);
document.addEventListener('livewire:navigated', () => initAllCharts(document));

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAllCharts(document), { once: true });
} else {
    initAllCharts(document);
}

export default LazyChart;

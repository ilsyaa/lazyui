---
title: Chart
description: Adaptive ApexCharts wrapper that automatically syncs with LazyUI light/dark mode, surface tokens, and Default/Soft palettes.
category: External
component: <x-lazy::chart>
---

# Chart

The **Chart** component (`<x-lazy::chart>`) wraps **ApexCharts** with automatic LazyUI theme and palette synchronization (`--chart-1` through `--chart-5`), Livewire `wire:ignore` & `wire:navigate` lifecycle cleanup, and a concise Blade API.

## Installation

```bash
php artisan lazy:component chart
npm install apexcharts
```

Published files:
* `resources/views/lazy-components/chart/index.blade.php`
* `resources/js/lazy/components/chart.js`
* `resources/css/lazy/components/chart.css`

---

## Basic Usage

```blade
<x-lazy::chart
    type="area"
    :height="280"
    :categories="['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']"
    :series="[
        ['name' => 'Revenue', 'data' => [12400, 15800, 14200, 19600, 22100, 24500]],
        ['name' => 'Expenses', 'data' => [8200, 9100, 8800, 10400, 11200, 11800]],
    ]"
/>
```

---

## Props `<x-lazy::chart>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string \| null` | auto | Element ID (accessible via `LazyChart.get(id)`). |
| `type` | `string` | `'area'` | `area`, `line`, `bar`, `donut`, `pie`, `radialBar`, `radar`, `polarArea`. |
| `series` | `array` | `[]` | Series array (for `donut`/`pie`/`radialBar`/`polarArea`, pass flat numeric array `[44, 32, 16, 8]`). |
| `categories` | `array` | `[]` | X-axis categories (or slice `labels` for `donut`/`pie`/`radialBar`/`polarArea`). |
| `height` | `int \| string` | `280` | Chart height in pixels. |
| `colors` | `array \| null` | `null` | Optional hex color array. Defaults to live `--chart-1`..`--chart-5` CSS tokens. |
| `stacked` | `bool` | `false` | Enables stacked bar/area series. |
| `horizontal` | `bool` | `false` | Renders horizontal bars when `type="bar"`. |
| `sparkline` | `bool` | `false` | Compact sparkline mode (hides axes, grid, legend). |
| `toolbar` | `bool` | `false` | Shows ApexCharts export/menu toolbar. |
| `legend` | `bool` | `true` | Shows legend. |
| `grid` | `bool` | `true` | Shows dashed horizontal gridlines. |
| `curve` | `string` | `'smooth'` | Line/area stroke curve (`smooth`, `straight`, `stepline`). |
| `options` | `array` | `[]` | Custom ApexCharts options deep-merged on top of LazyUI defaults. |

---

## JavaScript API (`window.LazyChart`)

Resolve the wrapper instance with `LazyChart.get(id)`. Access the underlying ApexCharts instance via `chart.chart`:

```js
const chart = LazyChart.get('revenue-chart');

if (chart) {
    // Update series, categories, or options at runtime
    chart.update({
        categories: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        series: [
            { name: 'Revenue', data: [25100, 27400, 26900, 31200, 33800, 36400] },
        ],
    });

    // Access the underlying native ApexCharts instance
    chart.chart?.toggleSeries('Revenue');

    // Destroy manually if needed
    // chart.destroy();
}
```

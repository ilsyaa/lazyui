---
title: Stat
description: Dashboard KPI metric card with auto-detected trend delta, semantic icon badge, footer slot, link support, and responsive stat.group grid.
category: Display
component: <x-lazy::stat>
---

# Stat

```bash
php artisan lazy:component stat
```

## Realtime JS API (`window.LazyStat`)

Resolve the instance with `LazyStat.get(id)` — static `LazyStat.update()` / `LazyStat.animate()` shortcuts do not exist.

- `LazyStat.get(id)` → `StatComponent | null`
- Instance methods: `.update({ value, delta, trend, description, label })`, `.setValue(value)`, `.animate()`, `.getData()`, `.on('update', ({ id, value, delta }) => ...)`, `.off(event, handler)`

```js
const stat = LazyStat.get('revenue-stat');

if (stat) {
    stat.on('update', ({ value, delta }) => {
        console.log('KPI updated:', value, delta);
    });

    stat.update({
        value: '$54,810',
        delta: '+16.8%',
        description: 'updated just now',
    });

    // Shorthand value-only update or replay entrance + count-up
    // stat.setValue('$55,100');
    // stat.animate();
    console.log(stat.getData());
}
```

```blade
<x-lazy::stat.group cols="3">
    <x-lazy::stat label="Total Revenue" value="$48,290" delta="+12.4%" description="vs last month" variant="success" />
    <x-lazy::stat label="Active Users" value="1,420" delta="+4.2%" description="vs last week" variant="info" />
    <x-lazy::stat label="Churn Rate" value="2.1%" delta="-0.6%" description="vs last month" variant="danger" />
</x-lazy::stat.group>
```

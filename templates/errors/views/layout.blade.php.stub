<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">

    <title>@yield('code', 'Error') — @yield('title', 'Something went wrong') · {{ config('app.name', 'Laravel') }}</title>

    <script src="{{ asset('lazy/theme.js') }}" data-navigate-once></script>

    @vite(['resources/css/lazy/app.css', 'resources/js/lazy/app.js'])
</head>
<body class="min-h-dvh bg-canvas font-sans text-primary antialiased selection:bg-accent selection:text-accent-foreground">
    <div class="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-12">
        {{-- PS2-Style Monochrome 3D Cubes & Circular Stars Canvas --}}
        <canvas
            data-lazy-error-canvas
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 block h-full w-full select-none"
        ></canvas>

        {{-- Quick Theme Toggle --}}
        <button
            type="button"
            onclick="window.LazySettings?.setTheme('toggle')"
            aria-label="Toggle theme"
            title="Toggle light / dark theme (Ctrl + D)"
            class="fixed top-6 right-6 z-20 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-subtle bg-card/80 text-muted backdrop-blur-xs transition-colors hover:bg-elevated hover:text-primary"
        >
            <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="8" />
                <path d="M12 4v16" />
            </svg>
        </button>

        {{-- Centered Error Content on Calm Space --}}
        <main class="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
            <p class="font-mono text-7xl font-medium tracking-tight text-primary tabular-nums sm:text-8xl">
                @yield('code', '500')
            </p>

            <h1 class="mt-4 text-lg font-medium tracking-tight text-primary">
                @yield('title', 'Something went wrong')
            </h1>

            <p class="mt-2 text-sm leading-relaxed text-secondary">
                @yield('message', 'An unexpected error occurred while processing your request')
            </p>

            <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
                @hasSection('actions')
                    @yield('actions')
                @else
                    <x-lazy::button href="{{ url('/') }}" size="sm">
                        Back to home
                    </x-lazy::button>

                    <x-lazy::button type="button" variant="outline" size="sm" onclick="window.history.back()">
                        Go back
                    </x-lazy::button>
                @endif
            </div>
        </main>
    </div>

    <script>
        (() => {
            const BAYER_4X4 = [
                [0, 8, 2, 10],
                [12, 4, 14, 6],
                [3, 11, 1, 9],
                [15, 7, 13, 5],
            ];

            const canvas = document.querySelector('[data-lazy-error-canvas]');
            if (!canvas || canvas.dataset.initialized === '1') {
                return;
            }
            canvas.dataset.initialized = '1';

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return;
            }

            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const cell = 3;
            let width = 0;
            let height = 0;
            let cols = 0;
            let rows = 0;
            let rafId = 0;

            const stars = Array.from({ length: 26 }, () => ({
                nx: Math.random(),
                ny: Math.random() * 0.72,
                phase: Math.random() * Math.PI * 2,
                flare: Math.random() < 0.18,
            }));

            const resize = () => {
                const rect = canvas.getBoundingClientRect();
                if (rect.width < 10 || rect.height < 10) {
                    return;
                }
                width = Math.floor(rect.width);
                height = Math.floor(rect.height);
                canvas.width = width;
                canvas.height = height;
                cols = Math.ceil(width / cell);
                rows = Math.ceil(height / cell);
            };

            const ro = new ResizeObserver(resize);
            ro.observe(canvas);
            resize();

            const plotDithered = (gx, gy, intensity, rgb) => {
                if (gx < 0 || gx >= cols || gy < 0 || gy >= rows || intensity <= 0.04) {
                    return;
                }
                const threshold = (BAYER_4X4[gy & 3][gx & 3] + 0.5) / 16;
                if (intensity > threshold) {
                    const alpha = Math.min(0.88, 0.2 + intensity * 0.65);
                    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
                    ctx.fillRect(gx * cell, gy * cell, cell - 0.5, cell - 0.5);
                }
            };

            const render = (now) => {
                const t = now * 0.001;
                const isDark =
                    document.documentElement.getAttribute('theme-mode') === 'dark' ||
                    document.documentElement.classList.contains('dark');
                const rgb = isDark ? '244, 244, 245' : '24, 24, 27';

                ctx.clearRect(0, 0, width, height);

                // 1. Sparse twinkling pixel stars in upper sky
                for (const star of stars) {
                    const sx = Math.floor(star.nx * cols);
                    const sy = Math.floor(star.ny * rows);
                    const twinkle = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * 1.7 + star.phase));

                    ctx.fillStyle = `rgba(${rgb}, ${(twinkle * 0.48).toFixed(2)})`;
                    ctx.fillRect(sx * cell, sy * cell, cell, cell);

                    if (star.flare && twinkle > 0.68) {
                        ctx.fillStyle = `rgba(${rgb}, ${(twinkle * 0.18).toFixed(2)})`;
                        for (let k = -2; k <= 2; k++) {
                            if (k === 0) {
                                continue;
                            }
                            ctx.fillRect((sx + k) * cell, sy * cell, cell, cell);
                            ctx.fillRect(sx * cell, (sy + k) * cell, cell, cell);
                        }
                    }
                }

                // 2. Layered Bayer-dithered undulating pixel wave horizon
                const layers = [
                    { base: 0.72, amp: 0.055, freq: 0.024, speed: 0.55, phase: 0.0, shade: 0.24 },
                    { base: 0.79, amp: 0.048, freq: 0.032, speed: -0.75, phase: 2.1, shade: 0.40 },
                    { base: 0.86, amp: 0.040, freq: 0.042, speed: 0.95, phase: 4.3, shade: 0.62 },
                ];

                for (let gx = 0; gx < cols; gx++) {
                    for (const layer of layers) {
                        const ridge =
                            rows * layer.base +
                            Math.sin(gx * layer.freq + t * layer.speed + layer.phase) * rows * layer.amp +
                            Math.cos(gx * layer.freq * 0.55 - t * layer.speed * 0.6 + layer.phase) * rows * (layer.amp * 0.45);
                        const startY = Math.max(0, Math.floor(ridge));

                        // Crisp ridge crest pixel
                        ctx.fillStyle = `rgba(${rgb}, ${(layer.shade * 0.65).toFixed(2)})`;
                        ctx.fillRect(gx * cell, startY * cell, cell - 0.5, cell - 0.5);

                        // Bayer-dithered fade below the ridge
                        const fadeDepth = Math.max(10, Math.floor(rows * 0.14));
                        const endY = Math.min(rows - 1, startY + fadeDepth);
                        for (let gy = startY + 1; gy <= endY; gy++) {
                            const falloff = 1 - (gy - startY) / fadeDepth;
                            plotDithered(gx, gy, layer.shade * falloff * falloff, rgb);
                        }
                    }
                }

                if (!reducedMotion) {
                    rafId = requestAnimationFrame(render);
                }
            };

            if (reducedMotion) {
                render(0);
            } else {
                rafId = requestAnimationFrame(render);
            }

            window.addEventListener('pagehide', () => {
                cancelAnimationFrame(rafId);
                ro.disconnect();
            }, { once: true });
        })();
    </script>
</body>
</html>

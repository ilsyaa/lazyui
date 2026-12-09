<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="color-scheme" content="light dark">

    <title>@yield('title', ucfirst('[path]') . ' — ' . config('app.name', 'Laravel'))</title>

    <script src="{{ asset('lazy/theme.js') }}?v={{ @filemtime(public_path('lazy/theme.js')) }}" data-navigate-once></script>
    <script data-navigate-once>(function(){try{var m=localStorage.getItem('lazy_dual_module')||'overview';document.documentElement.setAttribute('dual-module',m);if(localStorage.getItem('lazy_dual_panel')==='collapsed')document.documentElement.setAttribute('dual-panel','collapsed');}catch(e){}})();</script>

    @vite(['resources/css/lazy/app.css', 'resources/js/lazy/app.js'])
    @stack('styles')
</head>
<body class="bg-sidebar font-sans text-primary antialiased selection:bg-accent selection:text-accent-foreground">
    <div id="lazy-dual-shell" class="flex h-dvh overflow-hidden bg-sidebar">
        {{-- Mobile Backdrop --}}
        <div
            id="lazy-dual-backdrop"
            hidden
            class="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] lg:hidden"
        ></div>

        {{-- Desktop Full-Height Icon Rail --}}
        @persist('dual-rail')
            <aside class="hidden w-14 shrink-0 flex-col items-center bg-elevated/55 py-3 lg:flex">
                @include('[path].layouts.rail')
            </aside>
        @endpersist

        {{-- Right Workspace (Full-Width Header + Split Secondary Sidebar / Main Canvas) --}}
        <div class="flex min-h-0 min-w-0 flex-1 flex-col">
            @include('[path].layouts.header')

            <div class="flex min-h-0 min-w-0 flex-1">
                {{-- Secondary Sidebar (Desktop inline + Mobile drawer with rail) --}}
                @persist('dual-sidebar')
                    <aside
                        id="lazy-dual-sidebar"
                        class="fixed inset-y-0 left-0 z-50 flex max-w-[86vw] shrink-0 -translate-x-full bg-sidebar transition-transform duration-200 ease-out data-open:translate-x-0 lg:relative lg:z-30 lg:max-w-none lg:translate-x-0 lg:transition-none"
                    >
                        <div class="flex w-14 shrink-0 flex-col items-center bg-elevated/55 py-3 lg:hidden">
                            @include('[path].layouts.rail')
                        </div>

                        @include('[path].layouts.sidebar')
                    </aside>
                @endpersist

                {{-- Main Content Panel --}}
                <main class="lazy-main min-h-0 min-w-0 flex-1 overflow-y-auto bg-canvas">
                    <div class="w-full py-5 lg:py-8">
                        <x-lazy::layout.container :size="$containerSize ?? 'wide'" :centered="$containerCentered ?? true" class="px-4 sm:px-6 lg:px-10">
                            @yield('content')
                            {{ $slot ?? '' }}
                        </x-lazy::layout.container>
                    </div>
                </main>
            </div>
        </div>
    </div>

    @include('[path].layouts.settings-sheet')

    @stack('scripts')
</body>
</html>

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="color-scheme" content="light dark">

    <title>@yield('title', ucfirst('[path]') . ' — ' . config('app.name', 'Laravel'))</title>

    <script src="{{ asset('lazy/theme.js') }}?v={{ @filemtime(public_path('lazy/theme.js')) }}" data-navigate-once></script>
    <script data-navigate-once>if(localStorage.getItem('lazy_sidebar_mode')==='minimal')document.documentElement.setAttribute('sidebar-mode','minimal');</script>

    @vite(['resources/css/lazy/app.css', 'resources/js/lazy/app.js'])
    @stack('styles')
</head>
<body class="bg-sidebar font-sans text-primary antialiased selection:bg-accent selection:text-accent-foreground">
    <div class="flex h-dvh flex-col overflow-hidden bg-sidebar lg:flex-row">
        {{-- Mobile Backdrop --}}
        <div
            id="lazy-sidebar-backdrop"
            hidden
            aria-hidden="true"
            class="fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 lg:hidden"
        ></div>

        {{-- Unified Responsive Sidebar (Drawer on mobile, static sidebar on desktop) --}}
        @persist('lazy-sidebar')
            <aside
                id="lazy-sidebar"
                class="fixed inset-y-0 left-0 z-50 flex w-68 max-w-[82vw] shrink-0 -translate-x-full flex-col bg-sidebar transition-transform duration-200 ease-out data-open:translate-x-0 lg:relative lg:z-30 lg:max-w-none lg:translate-x-0 lg:transition-none"
            >
                @include('[path].layouts.sidebar')
            </aside>
        @endpersist

        {{-- Main Content Panel --}}
        <main class="lazy-main min-h-0 min-w-0 flex-1 overflow-y-auto bg-canvas">
            @include('[path].layouts.header')

            <div class="w-full px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
                <x-lazy::layout.container :size="$containerSize ?? 'wide'" :centered="$containerCentered ?? true">
                    @yield('content')
                    {{ $slot ?? '' }}
                </x-lazy::layout.container>
            </div>
        </main>
    </div>

    @include('[path].layouts.settings-sheet')

    @livewireScripts
    @stack('scripts')
</body>
</html>

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="color-scheme" content="light dark">

    <title>@yield('title', ucfirst('[path]') . ' — ' . config('app.name', 'Laravel'))</title>

    <script src="{{ asset('lazy/theme.js') }}?v={{ @filemtime(public_path('lazy/theme.js')) }}" data-navigate-once></script>

    @vite(['resources/css/lazy/app.css', 'resources/js/lazy/app.js'])
    @stack('styles')
</head>
<body class="min-h-dvh bg-canvas font-sans text-primary antialiased selection:bg-accent selection:text-accent-foreground">
    <div class="flex min-h-dvh flex-col">
        @include('[path].layouts.navbar')

        <main class="w-full flex-1 py-5 lg:py-8">
            <x-lazy::layout.container :size="$containerSize ?? 'wide'" class="px-4 sm:px-6 lg:px-10">
                @yield('content')
                {{ $slot ?? '' }}
            </x-lazy::layout.container>
        </main>
    </div>

    @include('[path].layouts.settings-sheet')

    @stack('scripts')
</body>
</html>

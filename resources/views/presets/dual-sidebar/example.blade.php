@extends('[path].layouts.app')

@section('title', 'Dashboard — ' . ucfirst('[path]'))

@section('breadcrumb')
    <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-1.5 text-xs whitespace-nowrap text-muted">
        <span class="hidden sm:inline">{{ ucfirst('[path]') }}</span>
        <svg class="hidden size-3 shrink-0 text-muted/60 sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m9 18 6-6-6-6" />
        </svg>
        <span class="truncate font-medium text-primary">Dashboard</span>
    </nav>
@endsection

@section('content')
    <x-lazy::layout.container size="wide" class="space-y-6">
        <div>
            <h1 class="text-xl font-semibold tracking-tight text-primary">{{ ucfirst('[path]') }}</h1>
            <p class="mt-1 text-sm text-secondary">Starter dual-sidebar layout ready for your application.</p>
        </div>

        <section class="lazy-surface rounded-2xl bg-card p-6">
            <h2 class="text-base font-semibold text-primary">Getting Started</h2>
            <p class="mt-1.5 text-sm leading-relaxed text-secondary">
                Edit this page at <code class="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-primary">resources/views/[path]/index.blade.php</code> and customize your modules in <code class="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-primary">resources/views/[path]/layouts/rail.blade.php</code> and <code class="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-primary">resources/views/[path]/layouts/sidebar.blade.php</code>.
            </p>
        </section>
    </x-lazy::layout.container>
@endsection

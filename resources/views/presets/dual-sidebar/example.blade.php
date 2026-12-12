@extends('[path].layouts.app')

@section('title', 'Dashboard — ' . ucfirst('[path]'))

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

<div class="flex min-h-0 flex-1 flex-col">
    {{-- Brand --}}
    <div data-lazy-sidebar-header class="relative flex items-center px-3 pt-3 pb-2">
        <a data-lazy-sidebar-brand href="{{ url('/[path]') }}" class="flex min-w-0 flex-1 items-center justify-between rounded-lg px-2.5 py-1.5 transition-colors hover:bg-elevated lg:mr-10">
            <div class="flex min-w-0 items-center gap-2.5">
                <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent text-xs font-bold text-accent-foreground">
                    {{ strtoupper(substr('[path]', 0, 1)) }}
                </span>
                <span data-sidebar-hide class="truncate text-sm font-semibold text-primary">{{ ucfirst('[path]') }}</span>
            </div>
            <span data-sidebar-hide class="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-muted">v2</span>
        </a>

        <button
            type="button"
            data-lazy-sidebar-toggle
            aria-label="Toggle sidebar"
            title="Toggle sidebar (Ctrl + B)"
            class="hidden size-8 shrink-0 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-elevated hover:text-primary lg:absolute lg:top-3.5 lg:right-3.5 lg:inline-flex"
        >
            <svg data-lazy-sidebar-toggle-icon class="size-4 transition-transform duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <path d="M9 4v16" />
                <path d="m15 10-2 2 2 2" />
            </svg>
        </button>
    </div>

    {{-- Navigation --}}
    <div data-lazy-scroll class="flex-1 overflow-y-auto px-3 py-2">
        <x-lazy::layout.nav label="Navigation">
            <x-lazy::layout.nav.group label="General" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="{{ url('/[path]') }}" :active="request()->is('[path]')">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" aria-hidden="true">
                            <path d="M7.88403 3.86687L5.88403 5.10813C3.98695 6.28551 3.0384 6.87421 2.5192 7.82274C2 8.77128 2 9.91549 2 12.2039V13.725C2 17.6258 2 19.5763 3.17157 20.7881C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.7881C22 19.5763 22 17.6258 22 13.725V12.2039C22 9.91549 22 8.77128 21.4808 7.82274C20.9616 6.87421 20.0131 6.28551 18.116 5.10812L16.116 3.86687C14.1106 2.62229 13.1079 2 12 2C10.8921 2 9.88939 2.62229 7.88403 3.86687Z" />
                            <path d="M12 15L12 18" />
                        </svg>
                    </x-slot:icon>
                    Dashboard
                </x-lazy::layout.nav.item>

                <x-lazy::layout.nav.item href="#" badge="12">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" aria-hidden="true">
                            <path stroke-linejoin="round" d="M9 9.5H9.0001" />
                            <path stroke-linejoin="round" d="M15 9.5H15.0001" />
                            <path d="M11.1481 21.5H12.851C16.7834 21.5 18.7496 21.5 19.9152 20.3616C20.1262 20.1555 20.3138 19.9267 20.4745 19.6793C21.3622 18.3131 20.9766 16.3851 20.2054 12.5291C19.6682 9.84329 19.3996 8.50036 18.5122 7.63543C18.3482 7.47557 18.1707 7.3301 17.9818 7.20061C16.9596 6.5 15.5901 6.5 12.851 6.5H11.1481C8.40907 6.5 7.03956 6.5 6.01737 7.20061C5.82845 7.3301 5.651 7.47557 5.48697 7.63543C4.5995 8.50036 4.33092 9.84329 3.79375 12.5291C3.02255 16.3851 2.63695 18.3131 3.52461 19.6793C3.68534 19.9267 3.87293 20.1555 4.08398 20.3616C5.24955 21.5 7.21574 21.5 11.1481 21.5Z" />
                            <path d="M9 6.51973V5.5C9 3.84315 10.3431 2.5 12 2.5C13.6569 2.5 15 3.84315 15 5.5V6.51973" />
                        </svg>
                    </x-slot:icon>
                    Orders
                </x-lazy::layout.nav.item>

                <x-lazy::layout.nav.group label="Management" collapsible>
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" aria-hidden="true">
                            <circle cx="9" cy="7" r="3.5" />
                            <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
                            <path d="M16 4.5a3.5 3.5 0 0 1 0 6.5" />
                            <path d="M21 20c0-2.6-1.6-4.8-4-5.6" />
                        </svg>
                    </x-slot:icon>
                    <x-lazy::layout.nav.item href="#">Users</x-lazy::layout.nav.item>
                    <x-lazy::layout.nav.item href="#">Roles &amp; Permissions</x-lazy::layout.nav.item>
                    <x-lazy::layout.nav.item href="#">Audit Logs</x-lazy::layout.nav.item>
                </x-lazy::layout.nav.group>
            </x-lazy::layout.nav.group>

            <x-lazy::layout.nav.group label="Other" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="#" dot="success">Activity</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#" dot="warning">Reports</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#" :disabled="true">Archived</x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>
        </x-lazy::layout.nav>
    </div>
</div>

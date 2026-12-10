<div data-dual-panel class="flex h-full min-h-0 w-58 flex-col bg-sidebar">
    {{-- Mobile Module Title (Desktop module pill sits in top header) --}}
    <div class="flex h-12 shrink-0 items-center justify-between gap-2 px-3 lg:hidden">
        <div class="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-elevated/70 px-2.5 py-1.5">
            <span data-dual-title="overview" class="truncate text-xs font-semibold text-primary">Overview</span>
            <span data-dual-title="automations" class="truncate text-xs font-semibold text-primary">Automations</span>
            <span data-dual-title="analytics" class="truncate text-xs font-semibold text-primary">Analytics</span>
            <span data-dual-title="settings" class="truncate text-xs font-semibold text-primary">Settings</span>
        </div>
    </div>

    {{-- Module Nav Sections --}}
    <div data-lazy-scroll class="flex-1 overflow-y-auto px-3 py-3 lg:pt-2">
        {{-- Automations Module --}}
        <x-lazy::layout.nav data-dual-section="automations" label="Automations" class="space-y-5">
            <x-lazy::layout.nav.group label="General" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="{{ url('/[path]') }}" :active="request()->is('[path]')">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="3" y="3" width="18" height="18" rx="3" />
                            <path d="M9 3v18M3 9h18" />
                        </svg>
                    </x-slot:icon>
                    Overview
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#" badge="12">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="6" cy="6" r="2.5" />
                            <circle cx="18" cy="18" r="2.5" />
                            <path d="M8.5 6H14a4 4 0 0 1 4 4v5.5" />
                        </svg>
                    </x-slot:icon>
                    All automations
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                        </svg>
                    </x-slot:icon>
                    History
                </x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>

            <x-lazy::layout.nav.group label="Folders" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="#" badge="4">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                        </svg>
                    </x-slot:icon>
                    Budget protection
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#" badge="2">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                        </svg>
                    </x-slot:icon>
                    Growth
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                        </svg>
                    </x-slot:icon>
                    Creative refresh
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                        </svg>
                    </x-slot:icon>
                    Reporting
                </x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>
        </x-lazy::layout.nav>

        {{-- Overview Module --}}
        <x-lazy::layout.nav data-dual-section="overview" label="Overview" class="space-y-5">
            <x-lazy::layout.nav.group label="Workspace" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="{{ url('/[path]') }}" :active="request()->is('[path]')">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
                        </svg>
                    </x-slot:icon>
                    Dashboard
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#" badge="3">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M22 12h-4l-3 7-4-14-3 7H2" />
                        </svg>
                    </x-slot:icon>
                    Activity
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="9" cy="7" r="3.5" />
                            <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
                            <path d="M16 4.5a3.5 3.5 0 0 1 0 6.5M21 20c0-2.6-1.6-4.8-4-5.6" />
                        </svg>
                    </x-slot:icon>
                    Team
                </x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>
            <x-lazy::layout.nav.group label="Shortcuts" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z" />
                        </svg>
                    </x-slot:icon>
                    Saved Views
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                            <path d="M14 2v6h6M8 13h8M8 17h5" />
                        </svg>
                    </x-slot:icon>
                    Reports
                </x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>
        </x-lazy::layout.nav>

        {{-- Analytics Module --}}
        <x-lazy::layout.nav data-dual-section="analytics" label="Analytics" class="space-y-5">
            <x-lazy::layout.nav.group label="Metrics" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 17l6-6 4 4 8-8" />
                            <path d="M17 7h4v4" />
                        </svg>
                    </x-slot:icon>
                    Traffic
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 3v9l6.5 3.5" />
                        </svg>
                    </x-slot:icon>
                    Conversions
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 19V5M9 19v-7M14 19v-11M19 19v-4" />
                        </svg>
                    </x-slot:icon>
                    Retention
                </x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>
            <x-lazy::layout.nav.group label="Exports" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="3" y="4" width="18" height="17" rx="2" />
                            <path d="M8 2v4M16 2v4M3 10h18" />
                        </svg>
                    </x-slot:icon>
                    Scheduled
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                        </svg>
                    </x-slot:icon>
                    CSV History
                </x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>
        </x-lazy::layout.nav>

        {{-- Settings Module --}}
        <x-lazy::layout.nav data-dual-section="settings" label="Settings" class="space-y-5">
            <x-lazy::layout.nav.group label="Configuration" variant="label" collapsible open>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="4" x2="20" y1="6" y2="6" />
                            <circle cx="9" cy="6" r="2" />
                            <line x1="4" x2="20" y1="12" y2="12" />
                            <circle cx="15" cy="12" r="2" />
                            <line x1="4" x2="20" y1="18" y2="18" />
                            <circle cx="10" cy="18" r="2" />
                        </svg>
                    </x-slot:icon>
                    General
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="2" y="5" width="20" height="14" rx="2" />
                            <path d="M2 10h20" />
                        </svg>
                    </x-slot:icon>
                    Billing
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="7.5" cy="15.5" r="4.5" />
                            <path d="m21 2-9.6 9.6M15.5 7.5 18 10" />
                        </svg>
                    </x-slot:icon>
                    API Keys
                </x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                        </svg>
                    </x-slot:icon>
                    Audit Logs
                </x-lazy::layout.nav.item>
            </x-lazy::layout.nav.group>
        </x-lazy::layout.nav>
    </div>
</div>

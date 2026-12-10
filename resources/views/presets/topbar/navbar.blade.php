<header class="sticky top-0 z-35 border-b border-subtle/60 bg-sidebar/90 backdrop-blur-md">
    <div class="mx-auto flex h-13 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-12 lg:px-10">
        {{-- Left: Mobile Menu + Brand + Horizontal Nav --}}
        <div class="flex min-w-0 flex-1 items-center gap-3 lg:gap-6">
            <button
                id="lazy-topbar-toggle"
                type="button"
                aria-label="Toggle navigation"
                aria-expanded="false"
                aria-controls="lazy-topbar-menu"
                class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-primary lg:hidden"
            >
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                    <path d="M4 8.5h16M4 15.5h10" />
                </svg>
            </button>

            <a href="{{ url('/[path]') }}" class="flex shrink-0 items-center gap-2.5">
                <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent text-xs font-bold text-accent-foreground">
                    {{ strtoupper(substr('[path]', 0, 1)) }}
                </span>
                <span class="truncate text-sm font-semibold text-primary">{{ ucfirst('[path]') }}</span>
            </a>

            <x-lazy::layout.nav orientation="horizontal" data-lazy-topbar-nav label="Primary" class="hidden lg:flex">
                <x-lazy::layout.nav.item href="{{ url('/[path]') }}" :active="true">
                    Overview
                </x-lazy::layout.nav.item>

                {{-- Orders Dropdown + Nested Submenu --}}
                <x-lazy::dropdown position="bottom-start" width="w-48" class="inline-flex items-center">
                    <x-slot:trigger>
                        <x-lazy::layout.nav.item as="button" chevron>Orders</x-lazy::layout.nav.item>
                    </x-slot:trigger>

                    <x-lazy::dropdown.item href="#">All Orders</x-lazy::dropdown.item>
                    <x-lazy::dropdown.item href="#">Pending Fulfillment</x-lazy::dropdown.item>
                    <x-lazy::dropdown.item href="#">Invoices</x-lazy::dropdown.item>
                    <x-lazy::dropdown.separator />
                    <x-lazy::dropdown.submenu label="Exports">
                        <x-lazy::dropdown.item href="#">CSV Export</x-lazy::dropdown.item>
                        <x-lazy::dropdown.item href="#">PDF Summary</x-lazy::dropdown.item>
                    </x-lazy::dropdown.submenu>
                </x-lazy::dropdown>

                {{-- Catalog Dropdown + Nested Submenu --}}
                <x-lazy::dropdown position="bottom-start" width="w-48" class="inline-flex items-center">
                    <x-slot:trigger>
                        <x-lazy::layout.nav.item as="button" chevron>Catalog</x-lazy::layout.nav.item>
                    </x-slot:trigger>

                    <x-lazy::dropdown.item href="#">Products</x-lazy::dropdown.item>
                    <x-lazy::dropdown.item href="#">Categories</x-lazy::dropdown.item>
                    <x-lazy::dropdown.submenu label="Inventory">
                        <x-lazy::dropdown.item href="#">Stock Levels</x-lazy::dropdown.item>
                        <x-lazy::dropdown.item href="#">Warehouses</x-lazy::dropdown.item>
                        <x-lazy::dropdown.item href="#">Suppliers</x-lazy::dropdown.item>
                    </x-lazy::dropdown.submenu>
                </x-lazy::dropdown>

                <x-lazy::layout.nav.item href="#">Customers</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">Analytics</x-lazy::layout.nav.item>

                {{-- Management Dropdown + Nested Submenu --}}
                <x-lazy::dropdown position="bottom-start" width="w-48" class="inline-flex items-center">
                    <x-slot:trigger>
                        <x-lazy::layout.nav.item as="button" chevron>Management</x-lazy::layout.nav.item>
                    </x-slot:trigger>

                    <x-lazy::dropdown.item href="#">Users</x-lazy::dropdown.item>
                    <x-lazy::dropdown.item href="#">Roles &amp; Permissions</x-lazy::dropdown.item>
                    <x-lazy::dropdown.separator />
                    <x-lazy::dropdown.submenu label="Security">
                        <x-lazy::dropdown.item href="#">Audit Logs</x-lazy::dropdown.item>
                        <x-lazy::dropdown.item href="#">API Keys</x-lazy::dropdown.item>
                    </x-lazy::dropdown.submenu>
                </x-lazy::dropdown>

                <x-lazy::layout.nav.item href="#">Billing</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">Campaigns</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">Invoices</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">Reports</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">Integrations</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">Webhooks</x-lazy::layout.nav.item>
                <x-lazy::layout.nav.item href="#">Audit Logs</x-lazy::layout.nav.item>

                {{-- Priority+ Overflow "More" Dropdown --}}
                <div data-topbar-more hidden class="shrink-0">
                    <x-lazy::dropdown position="bottom-end" width="w-52" class="inline-flex items-center">
                        <x-slot:trigger>
                            <x-lazy::layout.nav.item as="button" chevron>More</x-lazy::layout.nav.item>
                        </x-slot:trigger>

                        <div data-topbar-more-list class="space-y-0.5"></div>
                    </x-lazy::dropdown>
                </div>
            </x-lazy::layout.nav>
        </div>

        {{-- Right: Actions + Profile --}}
        <div class="flex shrink-0 items-center gap-1">
            @yield('header-actions')

            {{-- GitHub Link (Example) --}}
            <a
                href="https://github.com/ilsyaa/lazyui"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                title="GitHub"
                class="inline-flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-primary"
            >
                <svg class="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
            </a>

            {{-- Fullscreen Toggle --}}
            <button
                type="button"
                data-lazy-fullscreen-toggle
                aria-label="Toggle fullscreen"
                title="Toggle fullscreen"
                class="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-primary"
            >
                <svg data-fs-enter class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
                </svg>
                <svg data-fs-exit class="hidden size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />
                </svg>
            </button>

            {{-- Notifications Popover --}}
            <x-lazy::popover position="bottom-end" width="w-80 max-w-[calc(100vw-2rem)]" title="Notifications" :close-button="true" class="inline-flex items-center">
                <x-slot:trigger>
                    <button
                        type="button"
                        aria-label="Notifications"
                        title="Notifications"
                        class="relative inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-primary"
                    >
                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        <span class="absolute top-2 right-2 size-1.5 rounded-full bg-accent ring-2 ring-sidebar"></span>
                    </button>
                </x-slot:trigger>

                <div class="divide-y divide-subtle/40 pb-1">
                    <a href="#" class="flex items-start gap-2.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-elevated/60">
                        <span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent"></span>
                        <div class="min-w-0 flex-1">
                            <p class="text-xs font-medium text-primary">New order #1042 received</p>
                            <p class="mt-0.5 truncate text-[11px] text-muted">2 minutes ago · Sales</p>
                        </div>
                    </a>
                    <a href="#" class="flex items-start gap-2.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-elevated/60">
                        <span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-success"></span>
                        <div class="min-w-0 flex-1">
                            <p class="text-xs font-medium text-primary">Weekly backup completed</p>
                            <p class="mt-0.5 truncate text-[11px] text-muted">1 hour ago · System</p>
                        </div>
                    </a>
                    <a href="#" class="flex items-start gap-2.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-elevated/60">
                        <span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted/40"></span>
                        <div class="min-w-0 flex-1">
                            <p class="text-xs text-secondary">New team member joined</p>
                            <p class="mt-0.5 truncate text-[11px] text-muted">Yesterday · Workspace</p>
                        </div>
                    </a>
                </div>
            </x-lazy::popover>

            {{-- Profile Dropdown --}}
            <x-lazy::dropdown position="bottom-end" width="w-64" class="ml-1 inline-flex items-center">
                <x-slot:trigger>
                    <button
                        type="button"
                        aria-label="Open user menu"
                        class="inline-flex size-8 cursor-pointer items-center justify-center rounded-full p-0.5 ring-1.5 ring-white/85 transition-opacity hover:opacity-90 focus:outline-none"
                    >
                        <img
                            src="https://ui-avatars.com/api/?name=Administrator&background=555559&color=ffffff"
                            alt="Ilsyaa"
                            class="size-full rounded-full object-cover"
                        >
                    </button>
                </x-slot:trigger>

                {{-- User Info + Pill CTA --}}
                <div class="px-2.5 pt-2 pb-2.5">
                    <p class="truncate text-sm font-semibold text-primary">Ilsyaa</p>
                    <p class="truncate text-xs text-muted">admin@example.com</p>
                    <a
                        href="#"
                        class="mt-2.5 inline-flex h-8 w-full items-center justify-center rounded-full bg-accent px-3 text-xs font-medium text-accent-foreground transition-opacity hover:opacity-90"
                    >
                        Manage account
                    </a>
                </div>

                <x-lazy::dropdown.separator />

                <x-lazy::dropdown.item data-lazy-sheet-open="lazy-settings-sheet">
                    <x-slot:icon>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
                        </svg>
                    </x-slot:icon>
                    Appearance
                </x-lazy::dropdown.item>

                {{-- Inline Theme Segmented Switcher --}}
                <div class="flex items-center justify-between px-2 py-1.5 text-[13px] text-primary">
                    <span>Theme</span>
                    <div class="inline-grid grid-cols-3 items-center gap-0.5 rounded-full bg-elevated p-0.5">
                        <button
                            type="button"
                            data-theme-mode="light"
                            onclick="window.LazySettings?.setTheme('light')"
                            title="Light"
                            aria-label="Light theme"
                            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent text-muted transition-colors hover:text-primary data-active:border-black/8 data-active:bg-card data-active:text-primary dark:data-active:border-white/10"
                        >
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="4" />
                                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            data-theme-mode="dark"
                            onclick="window.LazySettings?.setTheme('dark')"
                            title="Dark"
                            aria-label="Dark theme"
                            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent text-muted transition-colors hover:text-primary data-active:border-black/8 data-active:bg-card data-active:text-primary dark:data-active:border-white/10"
                        >
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            data-theme-mode="auto"
                            onclick="window.LazySettings?.setTheme('auto')"
                            title="System"
                            aria-label="System theme"
                            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent text-muted transition-colors hover:text-primary data-active:border-black/8 data-active:bg-card data-active:text-primary dark:data-active:border-white/10"
                        >
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="8" />
                                <path d="M12 4v16" />
                            </svg>
                        </button>
                    </div>
                </div>

                <x-lazy::dropdown.separator />

                <x-lazy::dropdown.item href="#">Changelog</x-lazy::dropdown.item>
                <x-lazy::dropdown.item href="#">
                    <span class="flex items-center justify-between">
                        <span>Support</span>
                        <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M7 17 17 7M7 7h10v10" />
                        </svg>
                    </span>
                </x-lazy::dropdown.item>
                <x-lazy::dropdown.item href="#" variant="danger">Log out</x-lazy::dropdown.item>

                <x-lazy::dropdown.separator />

                <div class="flex items-center gap-3 px-2 py-1.5 text-[11px] text-muted">
                    <a href="#" class="transition-colors hover:text-primary">Privacy</a>
                    <a href="#" class="transition-colors hover:text-primary">Terms</a>
                </div>
            </x-lazy::dropdown>
        </div>
    </div>

    {{-- Mobile Dropdown Nav --}}
    <x-lazy::layout.nav id="lazy-topbar-menu" label="Mobile" hidden class="space-y-1 border-t border-subtle/60 bg-sidebar px-4 py-3 lg:hidden">
        <x-lazy::layout.nav.item href="{{ url('/[path]') }}" :active="true">Overview</x-lazy::layout.nav.item>
        <x-lazy::layout.nav.group label="Orders" collapsible>
            <x-lazy::layout.nav.item href="#">All Orders</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">Pending Fulfillment</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">Invoices</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">CSV Export</x-lazy::layout.nav.item>
        </x-lazy::layout.nav.group>
        <x-lazy::layout.nav.group label="Catalog" collapsible>
            <x-lazy::layout.nav.item href="#">Products</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">Categories</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">Stock Levels</x-lazy::layout.nav.item>
        </x-lazy::layout.nav.group>
        <x-lazy::layout.nav.item href="#">Customers</x-lazy::layout.nav.item>
        <x-lazy::layout.nav.item href="#">Analytics</x-lazy::layout.nav.item>
        <x-lazy::layout.nav.group label="Management" collapsible>
            <x-lazy::layout.nav.item href="#">Users</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">Roles &amp; Permissions</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">Audit Logs</x-lazy::layout.nav.item>
        </x-lazy::layout.nav.group>
        <x-lazy::layout.nav.item href="#">Billing</x-lazy::layout.nav.item>
    </x-lazy::layout.nav>
</header>

<script>
    (() => {
        const syncFullscreen = () => {
            const isFs = Boolean(document.fullscreenElement);
            document.querySelectorAll('[data-lazy-fullscreen-toggle]').forEach((btn) => {
                btn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
                btn.querySelector('[data-fs-enter]')?.classList.toggle('hidden', isFs);
                btn.querySelector('[data-fs-exit]')?.classList.toggle('hidden', !isFs);
            });
        };

        const layoutTopbarNav = () => {
            const nav = document.querySelector('[data-lazy-topbar-nav]');
            if (!nav) return;

            const moreEl = nav.querySelector('[data-topbar-more]');
            const moreList = moreEl?.querySelector('[data-topbar-more-list]');
            if (!moreEl || !moreList) return;

            const items = Array.from(nav.children).filter((el) => el !== moreEl && !el.hasAttribute('data-lazy-nav-indicator'));
            items.forEach((el) => el.removeAttribute('hidden'));
            moreEl.setAttribute('hidden', '');
            moreList.innerHTML = '';

            const available = nav.clientWidth;
            if (available <= 0) return;

            const gap = 4;
            let total = 0;
            items.forEach((el, idx) => {
                total += Math.ceil(el.getBoundingClientRect().width) + (idx > 0 ? gap : 0);
            });

            if (total <= available) return;

            moreEl.removeAttribute('hidden');
            const reserve = Math.ceil(moreEl.getBoundingClientRect().width) || 80;
            const maxVisible = available - reserve - gap;

            let used = 0;
            const overflowed = [];

            items.forEach((el, idx) => {
                const w = Math.ceil(el.getBoundingClientRect().width) + (idx > 0 ? gap : 0);
                if (used + w <= maxVisible && overflowed.length === 0) {
                    used += w;
                } else {
                    el.setAttribute('hidden', '');
                    overflowed.push(el);
                }
            });

            if (overflowed.length === 0) {
                moreEl.setAttribute('hidden', '');
                return;
            }

            overflowed.forEach((el) => {
                if (el.tagName === 'A') {
                    const link = document.createElement('a');
                    link.href = el.getAttribute('href') || '#';
                    link.className = 'lazy-dropdown-item flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-primary transition-colors duration-100 hover:bg-elevated/75';
                    link.textContent = el.textContent.trim();
                    moreList.appendChild(link);
                    return;
                }

                const triggerLabel = el.querySelector('[data-lazy-dropdown-trigger]')?.textContent?.trim();
                const panelLinks = Array.from(el.querySelectorAll('[data-lazy-dropdown-panel] a'));
                if (triggerLabel && panelLinks.length > 0) {
                    const groupLabel = document.createElement('div');
                    groupLabel.className = 'px-2 pt-2 pb-1 text-[11px] font-medium text-muted';
                    groupLabel.textContent = triggerLabel;
                    moreList.appendChild(groupLabel);

                    panelLinks.forEach((subLink) => {
                        const a = document.createElement('a');
                        a.href = subLink.getAttribute('href') || '#';
                        a.className = 'lazy-dropdown-item flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-primary transition-colors duration-100 hover:bg-elevated/75';
                        a.textContent = subLink.textContent.trim();
                        moreList.appendChild(a);
                    });
                }
            });
        };

        const observeTopbarNav = () => {
            const nav = document.querySelector('[data-lazy-topbar-nav]');
            if (!nav || nav.dataset.topbarObserved === 'true') return;
            nav.dataset.topbarObserved = 'true';
            new ResizeObserver(() => layoutTopbarNav()).observe(nav);
        };

        if (!window.__lazyTopbarBound) {
            window.__lazyTopbarBound = true;
            document.addEventListener('click', (e) => {
                const toggleBtn = e.target.closest?.('#lazy-topbar-toggle');
                if (toggleBtn) {
                    const menu = document.getElementById('lazy-topbar-menu');
                    if (!menu) return;
                    const isHidden = menu.hasAttribute('hidden');
                    menu.toggleAttribute('hidden', !isHidden);
                    toggleBtn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
                    return;
                }

                const fsBtn = e.target.closest?.('[data-lazy-fullscreen-toggle]');
                if (fsBtn) {
                    if (document.fullscreenElement) {
                        document.exitFullscreen?.().catch(() => {});
                    } else {
                        document.documentElement.requestFullscreen?.().catch(() => {});
                    }
                }
            });
            window.addEventListener('resize', layoutTopbarNav);
            document.addEventListener('fullscreenchange', syncFullscreen);
            document.addEventListener('livewire:navigated', () => {
                syncFullscreen();
                observeTopbarNav();
                requestAnimationFrame(layoutTopbarNav);
            });
        }

        syncFullscreen();
        observeTopbarNav();
        requestAnimationFrame(layoutTopbarNav);
        document.fonts?.ready?.then(layoutTopbarNav);
    })();
</script>

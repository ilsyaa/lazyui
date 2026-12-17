---
name: lazyui
description: Use whenever building or editing Laravel Blade / Livewire UI with LazyUI (<x-lazy::*> components, layout presets, theme tokens, LazySettings, LazyMotion, LazyToast, LazyAlert, LazyForm, Tiptap, DataTable, FilePond, or Chart). Covers installation, component props, events, JS APIs, and theming.
---

# LazyUI Component & Layout Skill

LazyUI is a Blade + Tailwind CSS v4 + Vanilla JS component and layout preset kit for Laravel applications (`velixs/lazyui`).

---

## 1. CLI Commands

- Install core CSS, JS (`LazyUI`, `LazyBaseComponent`, `animate`, `LazyMotion`), and `theme.js`:
  ```bash
  php artisan lazy:install
  ```
- Publish one or more components (`<x-lazy::name>`):
  ```bash
  php artisan lazy:component button
  php artisan lazy:component form
  php artisan lazy:component all
  ```
- Publish a layout preset (`sidebar-inset`, `topbar`, `dual-sidebar`):
  ```bash
  php artisan lazy:preset admin --preset=sidebar-inset
  ```
- Generate a feature template (`crud`, `crud-single`, `auth-split`, `auth-full`, `errors`, or `emails` — pass flags + `--no-interaction` when running from an AI agent):
  ```bash
  php artisan lazy:template crud --resource=products --model=Product --panel=admin --no-interaction
  php artisan lazy:template crud-single --resource=products --model=Product --panel=admin --no-interaction
  php artisan lazy:template auth-split --resource=auth --no-interaction
  php artisan lazy:template auth-full --resource=auth --no-interaction
  php artisan lazy:template errors --force --no-interaction
  php artisan lazy:template emails --no-interaction
  ```
- Publish the LazyUI AI Agent Skill (`SKILL.md` + `references/`):
  ```bash
  php artisan lazy:skill --target=.agents/skills/lazyui --force
  ```
- See [references/cli.md](references/cli.md), [references/theme.md](references/theme.md) (`window.LazySettings`), and [references/motion.md](references/motion.md) (`window.LazyMotion` & `data-lazy-motion`).

---

## 2. Semantic Theme Tokens (Always Use, Never Hardcode Colors)

- **Surfaces:** `bg-sidebar`, `bg-canvas`, `bg-card`, `bg-elevated`
- **Borders:** `border-subtle`, `border-strong`
- **Text:** `text-primary`, `text-secondary`, `text-muted`
- **Accent:** `bg-accent`, `text-accent-content`, `text-accent-foreground`
- **Status:** `text-success` / `bg-success`, `text-warning` / `bg-warning`, `text-danger` / `bg-danger`, `text-info` / `bg-info`
- **Adaptive surfaces:** `.lazy-surface` (cards/overlays) & `.lazy-control` (inputs/secondary buttons) adapt automatically to `theme-style="shadow|border|flat"` and `theme-mode="light|dark"` via `window.LazySettings`.

---

## 3. JavaScript API Convention (Instance-First)

All DOM-bound LazyUI components follow a single, consistent **instance-first** JS contract built on `LazyBaseComponent`:

```js
// 1. Always resolve the live component instance via LazyX.get(id)
const steps = LazySteps.get('onboarding-wizard');

if (steps) {
    // 2. Subscribe to events via .on(shortEventName, (detail, event) => ...)
    //    Short names auto-prefix with component's EVENT_PREFIX (e.g. 'change' -> 'lazy-steps-change')
    //    Returns an unsubscribe() function and auto-cleans up on Livewire wire:navigate
    const unsubscribe = steps.on('before-change', async ({ from, direction }) => {
        if (direction === 'next' && from === 1) {
            steps.setStatus(1, 'error');
            return false;
        }
        return true;
    });

    steps.on('change', ({ step }) => console.log('Active step:', step));

    // 3. Call methods directly on the resolved instance
    steps.next();
}
```

- **Do NOT invent or call static shortcuts** like `LazySteps.next(id)`, `LazySelect.setValue(id, v)`, `LazyDatePicker.getValue(id)`, `LazyForm('id')`, `LazyChart.update(id, ...)`, `LazyDataTable.reload(id)`, `LazyTiptap.getHTML(id)`, or `LazyFileUpload.getPond(id)` — those static methods do not exist. Always call `LazyX.get(id)?.method()` and `LazyX.get(id)?.on(...)`.
- **100% consistent across all categories:**
  - **Display & Input:** `LazySteps.get(id)`, `LazyRepeater.get(id)`, `LazyStat.get(id)`, `LazyTimeline.get(id)`, `LazyTabs.get(id)`, `LazyAccordion.get(id)`, `LazyAutocomplete.get(id)`, `LazyAvatarUpload.get(id)`, `LazySelect.get(id)`, `LazyColorPicker.get(id)`, `LazyDatePicker.get(id)`, `LazyTimePicker.get(id)`, `LazySlider.get(id)`, `LazyNumberInput.get(id)`, `LazyOtpInput.get(id)`, `LazyForm.get(id)` (plus `LazyForm.resetAll()`).
  - **Overlay:** `LazyCommand.get(id)`, `LazyContextMenu.get(id)`, `LazyDialog.get(id)`, `LazySheet.get(id)`, `LazyPopover.get(id)`, `LazyDropdown.get(id)` (simple overlays keep `open`/`close`/`toggle`/`closeAll` aliases alongside `.get(id)`).
  - **External wrappers:** `LazyX.get(id)` always returns the LazyUI wrapper (with `.on()` and LazyUI methods), while the underlying native library instance lives on a dedicated property:
    - `LazyFileUpload.get(id)?.pond` (FilePond)
    - `LazyChart.get(id)?.chart` (ApexCharts)
    - `LazyDataTable.get(id)?.dt` (DataTables v2)
    - `LazyTiptap.get(id)?.editor` / `LazyTiptapDocument.get(id)?.editor` (Tiptap v3 Editor)
- **Global singletons** that are not bound to a single DOM element remain static: `LazyToast.*`, `LazyAlert.*`, `LazySettings.*`, `LazyMotion.*`.

---

## 4. Preset & Template References

Read the matching reference before customizing a layout preset or scaffolding a feature template:

### Layout Presets
- [Sidebar Inset](references/presets/sidebar-inset.md) — `sidebar-inset` (collapsible sidebar + minimal icon rail & flyout)
- [Topbar](references/presets/topbar.md) — `topbar` (horizontal navbar + nested submenus & Priority+ overflow)
- [Dual Sidebar](references/presets/dual-sidebar.md) — `dual-sidebar` (icon rail module switcher + collapsible secondary panel)

### Feature Templates
- [CRUD (Multi-Page)](references/templates/crud.md) — `crud` (`index`, `create`, `show`, `edit`, `_form` with `wire:navigate`)
- [CRUD (Single-Page Sheet)](references/templates/crud-single.md) — `crud-single` (DataTable + slide-over Sheets with JSON `show`/`edit` endpoints)
- [Auth (Split Screen)](references/templates/auth-split.md) — `auth-split` (monochrome split-screen `login`, `register`, `forgot-password`, `reset-password` Blade views + `Route::view()`)
- [Auth (Full Screen)](references/templates/auth-full.md) — `auth-full` (centered full-screen `login`, `register`, `forgot-password`, `reset-password`, `verify-email`, `confirm-password`, `two-factor-challenge` Blade views + `Route::view()`)
- [HTTP Error Pages](references/templates/errors.md) — `errors` (401, 402, 403, 404, 419, 429, 500, 503 + `layout` in `resources/views/errors/`)
- [Email Templates](references/templates/emails.md) — `emails` (19 plug-and-play Blade email views across `auth/`, `team/`, `billing/`, `broadcast/` + `layout` in `resources/views/emails/`)

---

## 5. Component References

Read the relevant reference file before using complex props or JS APIs:

### Display
- [Accordion](references/components/display/accordion.md) — `<x-lazy::accordion>`
- [Avatar](references/components/display/avatar.md) — `<x-lazy::avatar>` & `<x-lazy::avatar.group>`
- [Badge](references/components/display/badge.md) — `<x-lazy::badge>`
- [Breadcrumb](references/components/display/breadcrumb.md) — `<x-lazy::breadcrumb>`
- [Button](references/components/display/button.md) — `<x-lazy::button>`
- [Callout](references/components/display/callout.md) — `<x-lazy::callout>`
- [Card](references/components/display/card.md) — `<x-lazy::card>`
- [Pagination](references/components/display/pagination.md) — `<x-lazy::pagination>`
- [Stat](references/components/display/stat.md) — `<x-lazy::stat>`
- [Steps](references/components/display/steps.md) — `<x-lazy::steps>` & `window.LazySteps`
- [Table](references/components/display/table.md) — `<x-lazy::table>`
- [Tabs](references/components/display/tabs.md) — `<x-lazy::tabs>`
- [Timeline](references/components/display/timeline.md) — `<x-lazy::timeline>`

### Input & Form
- [Autocomplete](references/components/input/autocomplete.md) — `<x-lazy::autocomplete>`
- [Avatar Upload](references/components/input/avatar-upload.md) — `<x-lazy::avatar-upload>` & `window.LazyAvatarUpload`
- [Checkbox](references/components/input/checkbox.md) — `<x-lazy::checkbox>`
- [Color Picker](references/components/input/color-picker.md) — `<x-lazy::color-picker>`
- [Date Picker](references/components/input/date-picker.md) — `<x-lazy::date-picker>`
- [Form](references/components/input/form.md) — `<x-lazy::form>` (Standard, `ajax`, Livewire `wire:submit`, `LazyForm.get('id').on(...)`)
- [Input](references/components/input/input.md) — `<x-lazy::input>`
- [Number Input](references/components/input/number-input.md) — `<x-lazy::number-input>` & `window.LazyNumberInput`
- [OTP Input](references/components/input/otp-input.md) — `<x-lazy::otp-input>`
- [Radio](references/components/input/radio.md) — `<x-lazy::radio>`
- [Repeater](references/components/input/repeater.md) — `<x-lazy::repeater>` & `window.LazyRepeater`
- [Select](references/components/input/select.md) — `<x-lazy::select>`
- [Slider](references/components/input/slider.md) — `<x-lazy::slider>`
- [Switch](references/components/input/switch.md) — `<x-lazy::switch>`
- [Textarea](references/components/input/textarea.md) — `<x-lazy::textarea>`
- [Time Picker](references/components/input/time-picker.md) — `<x-lazy::time-picker>`

### Layout
- [Container](references/components/layout/container.md) — `<x-lazy::layout.container>`
- [Navigation](references/components/layout/nav.md) — `<x-lazy::layout.nav>`

### Overlay
- [Alert](references/components/overlay/alert.md) — `<x-lazy::alert>` & `window.LazyAlert`
- [Command](references/components/overlay/command.md) — `<x-lazy::command>` & `window.LazyCommand`
- [Context Menu](references/components/overlay/context-menu.md) — `<x-lazy::context-menu>` & `window.LazyContextMenu`
- [Dialog](references/components/overlay/dialog.md) — `<x-lazy::dialog>` & `window.LazyDialog`
- [Dropdown](references/components/overlay/dropdown.md) — `<x-lazy::dropdown>`
- [Popover](references/components/overlay/popover.md) — `<x-lazy::popover>`
- [Sheet](references/components/overlay/sheet.md) — `<x-lazy::sheet>` & `window.LazySheet`
- [Toast](references/components/overlay/toast.md) — `<x-lazy::toast>` & `window.LazyToast`

### External / Heavy Integrations
- [Chart](references/components/external/chart.md) — `<x-lazy::chart>` (ApexCharts)
- [DataTable](references/components/external/datatable.md) — `<x-lazy::datatable>` (DataTables.net + Yajra SSR)
- [FilePond](references/components/external/filepond.md) — `<x-lazy::filepond>`
- [Tiptap](references/components/external/tiptap.md) — `<x-lazy::tiptap>` (Rich Editor)
- [Tiptap Document](references/components/external/tiptap-document.md) — `<x-lazy::tiptap-document>` (A4/Letter DOCX/PDF Editor)

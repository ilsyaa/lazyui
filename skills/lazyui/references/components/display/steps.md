# Steps (`<x-lazy::steps>`)

Publish with:
```bash
php artisan lazy:component steps
```

Multi-step progress indicator and interactive wizard supporting `horizontal`/`vertical` orientations, 7 visual variants (`default`, `chevron`, `bar`, `centered`, `icon-bar`, `detailed`, `cards`), per-step HTML5 required validation, async `before-change` guards via `.on()`, and `window.LazySteps.get(id)`.

## Usage

```blade
<x-lazy::steps id="onboarding" :current="1" :validate="true">
    <x-lazy::steps.item step="1" title="Account" description="Basic info" />
    <x-lazy::steps.item step="2" title="Workspace" description="Organization" />
    <x-lazy::steps.item step="3" title="Confirm" description="Review & finish" />

    <x-slot:panels>
        <x-lazy::steps.panel step="1">
            <x-lazy::input label="Email" type="email" required />
            <x-lazy::button data-lazy-steps-next>Continue</x-lazy::button>
        </x-lazy::steps.panel>
        <x-lazy::steps.panel step="2">
            <x-lazy::button variant="secondary" data-lazy-steps-prev>Back</x-lazy::button>
            <x-lazy::button data-lazy-steps-next>Review</x-lazy::button>
        </x-lazy::steps.panel>
        <x-lazy::steps.panel step="3">...</x-lazy::steps.panel>
    </x-slot:panels>
</x-lazy::steps>
```

## Props

- `<x-lazy::steps>`: `id`, `current` (`int`, default `1`), `orientation` (`horizontal|vertical`), `variant` (`default|chevron|bar|centered|icon-bar|detailed|cards`), `linear` (`bool`, default `true`), `validate` (`bool`, default `true`)
- `<x-lazy::steps.item>`: `step` (`int`), `title`, `description`, `status` (`auto|complete|current|upcoming|error`), `href`, `navigate` (`bool`), `icon` slot
- `<x-lazy::steps.panel>`: `step` (`int`)

## Declarative Triggers, Events & JS API

- Button attributes inside `<x-lazy::steps>`: `data-lazy-steps-next`, `data-lazy-steps-prev`, `data-lazy-steps-go="2"`
- Events (`lazy-steps-*`): `change` (`{ id, step, previous, direction }`), `invalid` (`{ id, step }`), plus instance hook `before-change` (`async ({ from, to, direction }) => boolean`)
- Always resolve the instance via `LazySteps.get(id)` (static `LazySteps.next()` / `LazySteps.onBeforeChange()` do not exist):
  - `steps.next()`, `steps.prev()`, `steps.go(step)`
  - `steps.setStatus(step, status)` (`complete | current | upcoming | error | auto`)
  - `steps.getState()` → `{ current, total }`
  - `steps.on(event, handler)` → returns `unsubscribe()`, `steps.off(event, handler)`

```js
const steps = LazySteps.get('onboarding');

if (steps) {
    // Sync or async guard — return false to cancel navigation
    const unbind = steps.on('before-change', async ({ from, direction }) => {
        if (direction === 'next' && from === 1) {
            const res = await fetch('/api/check-email');
            if (!res.ok) {
                steps.setStatus(1, 'error');
                return false;
            }
            steps.setStatus(1, 'auto');
        }
        return true;
    });

    steps.on('change', ({ step, previous, direction }) => {
        console.log(`Step ${previous} -> ${step} (${direction})`, steps.getState());
    });

    steps.on('invalid', ({ step }) => {
        console.warn(`Required fields missing on step ${step}`);
    });

    // Programmatic navigation
    steps.next();
}
```

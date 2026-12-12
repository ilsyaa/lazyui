@props([
    'method' => 'POST',
    'action' => null,
    'csrf' => true,
    'files' => false,
    'ajax' => false,
    'toast' => false,
    'novalidate' => false,
    'spacing' => 'md',
    'preventDoubleSubmit' => true,
    'disableOnSubmit' => false,
    'confirm' => null,
    'confirmTitle' => null,
    'confirmVariant' => null,
    'errorSummary' => false,
    'errorTitle' => 'Please fix the following errors:',
    'errorBag' => 'default',
])

@php
    $normalizedMethod = strtoupper((string) $method);
    if (! in_array($normalizedMethod, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        $normalizedMethod = 'POST';
    }

    $htmlMethod = $normalizedMethod === 'GET' ? 'GET' : 'POST';
    $needsSpoofing = in_array($normalizedMethod, ['PUT', 'PATCH', 'DELETE'], true);
    $includeCsrf = $csrf && $htmlMethod !== 'GET';

    $spacingClass = match ($spacing) {
        'none' => '',
        'sm' => 'space-y-3',
        'lg' => 'space-y-6',
        default => 'space-y-5',
    };

    $toastValue = is_string($toast) ? strtolower(trim($toast)) : $toast;
    $toastEnabled = $toastValue !== false && $toastValue !== null && $toastValue !== '' && $toastValue !== 'false' && $toastValue !== '0';
    $toastMode = match ($toastValue) {
        'summary' => 'summary',
        'first' => 'first',
        'each' => 'each',
        default => $toastEnabled ? 'input' : 'none',
    };

    $resolvedErrors = [];
    if ($errorSummary && isset($errors)) {
        $bag = $errorBag !== 'default' ? $errors->getBag($errorBag) : $errors;
        if ($bag->any()) {
            $resolvedErrors = $bag->all();
        }
    }
@endphp

<form
    method="{{ $htmlMethod }}"
    @if (filled($action)) action="{{ $action }}" @endif
    @if ($files) enctype="multipart/form-data" @endif
    @if ($novalidate) novalidate @endif
    data-lazy-form
    @if ($ajax) data-ajax="true" @endif
    @if ($toastEnabled) data-toast="{{ $toastMode }}" @endif
    @if ($preventDoubleSubmit) data-prevent-double-submit="true" @endif
    @if ($disableOnSubmit) data-disable-on-submit="true" @endif
    @if ($errorSummary) data-error-summary="true" @endif
    @if (filled($errorTitle)) data-error-title="{{ $errorTitle }}" @endif
    @if (filled($confirm)) data-confirm="{{ $confirm }}" @endif
    @if (filled($confirmTitle)) data-confirm-title="{{ $confirmTitle }}" @endif
    @if (filled($confirmVariant)) data-confirm-variant="{{ $confirmVariant }}" @endif
    {{ $attributes->class(['w-full', $spacingClass]) }}
>
    @if ($includeCsrf)
        @csrf
    @endif

    @if ($needsSpoofing)
        @method($normalizedMethod)
    @endif

    @if ($errorSummary || $ajax)
        <div
            role="alert"
            data-lazy-form-errors
            @if ($resolvedErrors === []) hidden @endif
            class="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-xs text-danger"
        >
            <div class="flex items-start gap-2.5">
                <svg class="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v4" />
                    <circle cx="12" cy="16" r="0.75" fill="currentColor" stroke="none" />
                </svg>
                <div class="min-w-0 flex-1 space-y-1">
                    @if (filled($errorTitle))
                        <p data-lazy-form-error-title class="font-medium">{{ $errorTitle }}</p>
                    @endif
                    <ul data-lazy-form-error-list class="list-disc space-y-0.5 pl-4">
                        @foreach ($resolvedErrors as $message)
                            <li>{{ $message }}</li>
                        @endforeach
                    </ul>
                </div>
            </div>
        </div>
    @endif

    {{ $slot }}

    @isset($actions)
        <div class="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            {{ $actions }}
        </div>
    @endisset
</form>

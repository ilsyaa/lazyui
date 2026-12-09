@props([
    'position' => 'bottom-right',
    'duration' => 4000,
    'max' => 4,
    'flash' => true,
    'pauseOnHover' => false,
])

@php
    $flashToasts = [];

    if ($flash && request()->hasSession()) {
        $toastFlash = session('lazy-toast');
        if (is_array($toastFlash) && ! empty($toastFlash['title'])) {
            $flashToasts[] = $toastFlash;
        } elseif (is_string($toastFlash) && $toastFlash !== '') {
            $flashToasts[] = ['title' => $toastFlash, 'variant' => 'default'];
        }

        foreach (['lazy-toast-success' => 'success', 'lazy-toast-error' => 'danger', 'lazy-toast-warning' => 'warning', 'lazy-toast-info' => 'info'] as $key => $variant) {
            $msg = session($key);
            if (is_string($msg) && $msg !== '') {
                $flashToasts[] = ['title' => $msg, 'variant' => $variant];
            }
        }
    }

    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    data-lazy-toast-container
    data-position="{{ $position }}"
    data-duration="{{ $duration }}"
    data-max="{{ $max }}"
    @if ($pauseOnHover) data-pause-on-hover @endif
    aria-live="polite"
    aria-relevant="additions text"
    {{ $attributes->class(['lazy-toast-container fixed z-80 pointer-events-none flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5']) }}
>
    @if (! empty($flashToasts))
        <script type="application/json" data-lazy-toast-flash>{!! json_encode($flashToasts, $jsonFlags) !!}</script>
    @endif
</div>

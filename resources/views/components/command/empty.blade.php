<div data-lazy-command-empty hidden class="py-10 text-center">
    <p class="text-sm font-medium text-primary">{{ $slot->isNotEmpty() ? $slot : 'No results found.' }}</p>
    <p class="mt-1 text-xs text-muted">Try adjusting your search query or scope filters.</p>
</div>

@props([
    'mode' => 'multi',
])

<template data-dt-expand-template data-expand-mode="{{ $mode }}">{{ $slot }}</template>

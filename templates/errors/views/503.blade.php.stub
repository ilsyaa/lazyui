@extends('errors.layout')

@section('code', '503')
@section('title', 'Service Unavailable')
@section('message', __($exception->getMessage() ?: 'We are currently performing scheduled maintenance. Please check back soon.'))

@section('actions')
    <x-lazy::button type="button" size="sm" onclick="window.location.reload()">
        Check again
    </x-lazy::button>
@endsection

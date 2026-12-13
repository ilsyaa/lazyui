@extends('errors.layout')

@section('code', '419')
@section('title', 'Page Expired')
@section('message', 'Your session has expired. Please refresh the page and try again.')

@section('actions')
    <x-lazy::button type="button" size="sm" onclick="window.location.reload()">
        Refresh page
    </x-lazy::button>

    <x-lazy::button href="{{ url('/') }}" variant="outline" size="sm">
        Back to home
    </x-lazy::button>
@endsection

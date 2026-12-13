@extends('errors.layout')

@section('code', '500')
@section('title', 'Server Error')
@section('message', 'Something went wrong on our end. Please try again in a moment.')

@section('actions')
    <x-lazy::button type="button" size="sm" onclick="window.location.reload()">
        Try again
    </x-lazy::button>

    <x-lazy::button href="{{ url('/') }}" variant="outline" size="sm">
        Back to home
    </x-lazy::button>
@endsection

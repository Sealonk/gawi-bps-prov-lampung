<?php

use App\Http\Controllers\Auth\SsoController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// SSO Routes (Must be in web.php for Session persistence)
Route::get('api/auth/sso/redirect', [SsoController::class, 'redirect'])->name('sso.redirect');
Route::get('api/auth/sso/callback', [SsoController::class, 'callback'])->name('sso.callback');
Route::get('api/auth/sso/logout', [SsoController::class, 'logout'])->name('sso.logout');

// Route alias tanpa prefix api
Route::get('auth/sso/redirect', [SsoController::class, 'redirect']);
Route::get('auth/sso/callback', [SsoController::class, 'callback']);
Route::get('auth/sso/logout', [SsoController::class, 'logout']);

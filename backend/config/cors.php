<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', env('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000'))))),

    /*
     * Saat pengembangan, frontend sering diakses lewat IP LAN (mis. http://192.168.1.10:5173)
     * sehingga origin tidak cocok dengan daftar di atas dan browser memblokir request
     * (tanpa header Access-Control-Allow-Origin). Pola di bawah hanya aktif bila
     * APP_ENV=local agar aman untuk produksi.
     */
    'allowed_origins_patterns' => env('APP_ENV') === 'local'
        ? ['#^http://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$#', '#^http://(\d{1,3}\.){3}\d{1,3}(:\d+)?$#']
        : [],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['Content-Disposition'],

    'max_age' => 0,

    'supports_credentials' => true,

];

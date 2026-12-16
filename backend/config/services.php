<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'ssobps' => [
        'keycloak_url'      => env('KEYCLOAK_URL', env('SSO_BPS_URL', 'https://accounts.bps.go.id')),
        'realm'             => env('REALM', env('SSO_BPS_REALM', 'pegawai')),
        'client_id'         => env('CLIENT_ID', env('SSO_BPS_CLIENT_ID')),
        'client_secret'     => env('CLIENT_SECRET', env('SSO_BPS_CLIENT_SECRET')),
        'api_client_id'     => env('SSO_BPS_API_CLIENT_ID', env('CLIENT_ID', env('SSO_BPS_CLIENT_ID'))),
        'api_client_secret' => env('SSO_BPS_API_CLIENT_SECRET', env('CLIENT_SECRET', env('SSO_BPS_CLIENT_SECRET'))),
        'redirect_uri'      => env('REDIRECT_URI', env('SSO_BPS_REDIRECT_URI')),
        'scope'             => env('SSO_BPS_SCOPE', 'openid profile email'),
    ],

    'wawai' => [
        'api_key' => env('WAWAI_PEGAWAI_API_KEY'),
        'url' => env('WAWAI_PEGAWAI_URL'),
    ],

    'uploader' => [
        'enabled' => filter_var(env('UPLOADER_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
        'base_url' => rtrim((string) env('UPLOADER_BASE_URL', 'https://gawi.web.bps.go.id/storage'), '/'),
        'api_token' => env('UPLOADER_API_TOKEN'),
        'timeout' => (int) env('UPLOADER_TIMEOUT', 30),
    ],

];

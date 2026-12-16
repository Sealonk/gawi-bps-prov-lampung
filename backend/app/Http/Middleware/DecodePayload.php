<?php

namespace App\Http\Middleware;

use App\Helpers\PayloadHelper;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class DecodePayload
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->query('token') ?: $request->input('token');
        if ($token && $token !== 'null' && $token !== 'undefined' && ! $request->hasHeader('Authorization')) {
            $request->headers->set('Authorization', 'Bearer '.$token);
        }

        if (($request->isMethod('POST') || $request->isMethod('PUT') || $request->isMethod('PATCH'))
            && strpos($request->headers->get('Content-Type', ''), 'multipart') === false) {
            $decoded = PayloadHelper::decode($request);
            $request->replace($decoded);
        }

        return $next($request);
    }
}

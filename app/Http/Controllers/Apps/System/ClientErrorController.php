<?php

namespace App\Http\Controllers\Apps\System;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

/**
 * Menerima laporan error JavaScript dari browser (beacon) supaya kegagalan
 * yang terjadi sebelum request dikirim tetap punya jejak di server.
 */
class ClientErrorController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:500'],
            'source' => ['nullable', 'string', 'max:300'],
            'line' => ['nullable', 'integer'],
            'column' => ['nullable', 'integer'],
            'stack' => ['nullable', 'string', 'max:4000'],
            'url' => ['nullable', 'string', 'max:500'],
            'userAgent' => ['nullable', 'string', 'max:300'],
            'context' => ['nullable', 'string', 'max:120'],
        ]);

        $record = [
            'at' => now()->toIso8601String(),
            'ip' => $request->ip(),
            'user_id' => optional($request->user())->id,
            'context' => $data['context'] ?? null,
            'message' => $data['message'],
            'source' => $data['source'] ?? null,
            'line' => $data['line'] ?? null,
            'column' => $data['column'] ?? null,
            'url' => $data['url'] ?? null,
            'user_agent' => $data['userAgent'] ?? $request->userAgent(),
            'stack' => isset($data['stack']) ? mb_substr($data['stack'], 0, 4000) : null,
        ];

        File::append(
            storage_path('logs/client-errors.log'),
            json_encode($record, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE).PHP_EOL
        );

        return response()->noContent();
    }
}

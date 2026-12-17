<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class WebhookEndpoint extends Model
{
    use HasFactory;

    public const EVENT_TRANSACTION_COMPLETED = 'transaction.completed';

    public const EVENT_STOCK_UPDATED = 'stock.updated';

    public const EVENT_TEST = 'webhook.test';

    /**
     * Event yang bisa dilanggan endpoint. Urutan ini dipakai API & UI.
     */
    public const EVENTS = [
        self::EVENT_TRANSACTION_COMPLETED,
        self::EVENT_STOCK_UPDATED,
    ];

    protected $fillable = [
        'name',
        'url',
        'secret',
        'events',
        'description',
        'is_active',
        'last_success_at',
        'last_failure_at',
    ];

    protected $hidden = [
        'secret',
    ];

    protected $casts = [
        'events' => 'array',
        'is_active' => 'boolean',
        'secret' => 'encrypted',
        'last_success_at' => 'datetime',
        'last_failure_at' => 'datetime',
    ];

    public static function generateSecret(): string
    {
        return 'whsec_'.Str::random(40);
    }

    public function deliveries()
    {
        return $this->hasMany(WebhookDelivery::class);
    }

    /**
     * Apakah endpoint aktif dan berlangganan event tertentu.
     */
    public function receives(string $event): bool
    {
        return $this->is_active && in_array($event, $this->events ?? [], true);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WebhookDelivery extends Model
{
    use HasFactory;

    protected $fillable = [
        'webhook_endpoint_id',
        'event',
        'delivery_uuid',
        'payload',
        'attempts',
        'response_status',
        'response_body',
        'last_error',
        'delivered_at',
        'failed_at',
    ];

    protected $casts = [
        'webhook_endpoint_id' => 'integer',
        'payload' => 'array',
        'attempts' => 'integer',
        'response_status' => 'integer',
        'delivered_at' => 'datetime',
        'failed_at' => 'datetime',
    ];

    public function endpoint()
    {
        return $this->belongsTo(WebhookEndpoint::class, 'webhook_endpoint_id');
    }
}

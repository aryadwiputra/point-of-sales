<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WebhookDeliveryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'webhook_endpoint_id' => $this->webhook_endpoint_id,
            'event' => $this->event,
            'delivery_uuid' => $this->delivery_uuid,
            'payload' => $this->payload,
            'attempts' => (int) $this->attempts,
            'response_status' => $this->response_status !== null ? (int) $this->response_status : null,
            'response_body' => $this->response_body,
            'last_error' => $this->last_error,
            'delivered_at' => optional($this->delivered_at)->toISOString(),
            'failed_at' => optional($this->failed_at)->toISOString(),
            'created_at' => optional($this->created_at)->toISOString(),
        ];
    }
}

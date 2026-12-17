<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WebhookEndpointResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'url' => $this->url,
            'secret' => $this->secret,
            'events' => $this->events ?? [],
            'description' => $this->description,
            'is_active' => (bool) $this->is_active,
            'last_success_at' => optional($this->last_success_at)->toISOString(),
            'last_failure_at' => optional($this->last_failure_at)->toISOString(),
            'deliveries_count' => $this->whenCounted('deliveries'),
            'created_at' => optional($this->created_at)->toISOString(),
            'updated_at' => optional($this->updated_at)->toISOString(),
        ];
    }
}

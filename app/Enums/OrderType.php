<?php

namespace App\Enums;

enum OrderType: string
{
    case InStore = 'in_store';
    case Takeaway = 'takeaway';
    case Delivery = 'delivery';

    public function label(): string
    {
        return match ($this) {
            self::InStore => 'Di Tempat',
            self::Takeaway => 'Bawa Pulang',
            self::Delivery => 'Diantar',
        };
    }

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}

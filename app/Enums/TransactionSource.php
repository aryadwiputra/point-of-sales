<?php

namespace App\Enums;

enum TransactionSource: string
{
    case Pos = 'pos';
    case DineIn = 'dine_in';
    case Api = 'api';

    public function label(): string
    {
        return match ($this) {
            self::Pos => 'POS',
            self::DineIn => 'Dine-in',
            self::Api => 'API',
        };
    }

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}

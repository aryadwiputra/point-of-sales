<?php

namespace App\Enums;

enum PaymentApprovalStatus: string
{
    case Approved = 'approved';
    case Pending = 'pending';
    case Denied = 'denied';

    public function label(): string
    {
        return match ($this) {
            self::Approved => 'Disetujui',
            self::Pending => 'Menunggu Persetujuan',
            self::Denied => 'Ditolak',
        };
    }
}

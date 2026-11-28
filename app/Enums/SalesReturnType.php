<?php

namespace App\Enums;

enum SalesReturnType: string
{
    case RefundCash = 'refund_cash';
    case StoreCredit = 'store_credit';
}

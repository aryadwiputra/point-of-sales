<?php

namespace App\Queries\Settings;

use App\Models\PaymentSetting;
use App\Services\OutletAccessService;

class PaymentSettingQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function forActiveOutlet(): PaymentSetting
    {
        return PaymentSetting::forOutletOrCreate($this->outletAccessService->activeOutlet(request()));
    }

    public function isLocalAppUrl(string $appUrl): bool
    {
        $host = parse_url($appUrl, PHP_URL_HOST);

        return in_array($host, ['localhost', '127.0.0.1'], true)
            || str_ends_with((string) $host, '.test');
    }
}

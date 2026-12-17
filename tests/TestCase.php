<?php

namespace Tests;

use App\Support\BotGuard;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Crypt;

abstract class TestCase extends BaseTestCase
{
    /**
     * Default test suite: bypass single-outlet legacy aktif. Sebagian besar
     * suite menguji logika fitur, bukan gerbang outlet; user factory sering
     * tanpa penugasan outlet. Test gerbang outlet men-set config secara
     * eksplisit (lihat OutletAccessTest, PhaseTwoSecurityHardeningTest).
     */
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('security.outlet.legacy_single_outlet_bypass', true);
    }

    protected function botGuardPayload(): array
    {
        $payload = BotGuard::payload();

        return [
            $payload['honeypot_field'] => '',
            $payload['token_field'] => Crypt::encryptString(json_encode([
                'iat' => now()->subSeconds(max(3, config('security.bot_guard.min_submit_seconds', 2) + 1))->timestamp,
                'nonce' => 'test-nonce',
            ], JSON_THROW_ON_ERROR)),
        ];
    }

    protected function recentlyConfirmedSession(): array
    {
        return [
            'auth.password_confirmed_at' => time(),
        ];
    }
}

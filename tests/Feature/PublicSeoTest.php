<?php

namespace Tests\Feature;

use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PublicSeoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Gate `setup.gate` membuka halaman publik hanya setelah instalasi selesai.
        Setting::set('app_setup_completed', true);
    }

    public function test_public_page_has_server_rendered_metadata(): void
    {
        $response = $this->get('/fitur');

        $response->assertOk();
        $response->assertSee(
            '<title data-inertia>Fitur POS Open Source: Kasir, Stok, CRM &amp; Laporan — Dikasir</title>',
            false
        );
        $response->assertSee(
            '<link rel="canonical" href="'.url('/fitur').'" data-inertia="canonical">',
            false
        );
        $response->assertSee(
            '<link rel="alternate" hreflang="en" href="'.url('/fitur').'?lang=en" data-inertia="alternate-en">',
            false
        );
    }

    public function test_english_public_page_uses_english_metadata(): void
    {
        $response = $this->get('/fitur?lang=en');

        $response->assertOk();
        $response->assertSee('<html lang="en">', false);
        $response->assertSee(
            '<title data-inertia>POS Features: Checkout, Inventory, CRM &amp; Reports — Dikasir</title>',
            false
        );
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Public/Features')
            ->where('seo.locale', 'en')
            ->where('seo.canonical', url('/fitur').'?lang=en')
        );
    }

    public function test_accept_language_does_not_change_public_page_locale(): void
    {
        $response = $this->withHeader('Accept-Language', 'en-US,en;q=0.9')->get('/fitur');

        $response->assertOk();
        $response->assertSee('<html lang="id">', false);
        $response->assertInertia(fn (Assert $page) => $page
            ->where('seo.locale', 'id')
            ->where('seo.canonical', url('/fitur'))
        );
    }

    public function test_login_is_noindex(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    public function test_sitemap_and_robots_are_publishable(): void
    {
        $sitemap = file_get_contents(public_path('sitemap.xml'));
        $robots = file_get_contents(public_path('robots.txt'));

        $this->assertStringContainsString('<loc>https://dikasir.web.id/fitur</loc>', $sitemap);
        $this->assertStringContainsString('hreflang="en"', $sitemap);
        $this->assertStringContainsString('Sitemap: https://dikasir.web.id/sitemap.xml', $robots);
        $this->assertStringContainsString('Disallow: /dashboard', $robots);
    }
}

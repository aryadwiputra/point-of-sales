<?php

namespace Tests\Feature;

use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PublicRoadmapTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Gate `setup.gate` membuka roadmap hanya setelah instalasi selesai.
        Setting::set('app_setup_completed', true);
    }

    public function test_roadmap_page_exposes_latest_github_commit(): void
    {
        Http::fake([
            'api.github.com/*' => Http::response([
                [
                    'sha' => 'abc1234deadbeef',
                    'html_url' => 'https://github.com/aryadwiputra/point-of-sales/commit/abc1234deadbeef',
                    'commit' => ['committer' => ['date' => '2026-11-29T13:49:12Z']],
                ],
            ]),
        ]);

        $this->get('/roadmap')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Roadmap')
                ->where('latestCommit.sha', 'abc1234deadbeef')
                ->where('latestCommit.short', 'abc1234')
                ->where('latestCommit.date', '2026-11-29T13:49:12Z')
                ->where('latestCommit.url', 'https://github.com/aryadwiputra/point-of-sales/commit/abc1234deadbeef')
            );

        $this->get('/roadmap')->assertOk();

        $githubCalls = Http::recorded(fn ($request) => str_contains($request->url(), 'api.github.com'));

        $this->assertCount(1, $githubCalls);
    }

    public function test_roadmap_page_survives_github_errors(): void
    {
        Http::fake([
            'api.github.com/*' => Http::response(['message' => 'API rate limit exceeded'], 403),
        ]);

        $this->get('/roadmap')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Roadmap')
                ->where('latestCommit', null)
            );
    }
}

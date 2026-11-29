<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class GitHubRepositoryService
{
    /**
     * Latest commit on the default branch, cached for an hour.
     *
     * @return array{sha: string, short: string, date: string, url: string}|null
     */
    public function latestCommit(): ?array
    {
        return Cache::remember('github:latest-commit', 3600, fn () => $this->fetchLatestCommit());
    }

    /**
     * @return array{sha: string, short: string, date: string, url: string}|null
     */
    private function fetchLatestCommit(): ?array
    {
        $repository = (string) config('services.github.repository');

        if ($repository === '') {
            return null;
        }

        $request = Http::timeout(3)
            ->accept('application/vnd.github+json')
            ->withHeaders(['User-Agent' => 'Dikasir']);

        $token = config('services.github.token');

        if (filled($token)) {
            $request = $request->withToken((string) $token);
        }

        try {
            $response = $request->get("https://api.github.com/repos/{$repository}/commits", [
                'per_page' => 1,
            ]);
        } catch (Throwable) {
            return null;
        }

        $commit = $response->successful() ? ($response->json()[0] ?? null) : null;

        if (! is_array($commit) || blank($commit['sha'] ?? null)) {
            return null;
        }

        $date = $commit['commit']['committer']['date'] ?? null;

        if (blank($date)) {
            return null;
        }

        try {
            Carbon::parse($date);
        } catch (Throwable) {
            return null;
        }

        return [
            'sha' => $commit['sha'],
            'short' => substr($commit['sha'], 0, 7),
            'date' => $date,
            'url' => $commit['html_url'] ?? "https://github.com/{$repository}/commit/{$commit['sha']}",
        ];
    }
}

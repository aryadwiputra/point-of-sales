# Dikasir SEO Action Plan

**Audit date:** 2026-12-04  
**Recheck date:** 2027-01-03  
**Health score:** 52 / 100

## Quick Wins — Days 1–7

| # | Action | Priority | Surface | Effort | Unblocks / Depends on | Verify / Falsify | Leading indicator |
|---|---|---|---|---|---|---|---|
| 1 | Add `noindex, nofollow` to `/login`; remove demo emails and the shared password from production; add `X-Robots-Tag` for auth/token routes | Critical | Codebase | Low | Unblocks safe indexing and removes a credential exposure | `curl -I /login` shows `X-Robots-Tag: noindex`; page no longer contains demo emails | GSC reports `/login` as excluded by noindex |
| 2 | Publish `sitemap.xml` with the five public pages plus hreflang alternates; add `Sitemap:` to `robots.txt`; submit to GSC/Bing | High | Codebase | Low | Unblocks discovery of all five pages | `/sitemap.xml` 200 `application/xml`; robots.txt contains the Sitemap line | GSC/Bing process the sitemap and discover five URLs |
| 3 | Stop appending `- Dikasir` when the title already contains the brand; rewrite short titles and descriptions | High | Codebase | Low | Depends on no schema change; unblocks CTR | Rendered `<title>` contains Dikasir once; page_checks title 30–60 and description 120–160 | Higher CTR on existing impressions |
| 4 | Make `?lang` the only language source: default `id`, `?lang=en` for English; align html lang, og:locale, inLanguage, canonical, hreflang | High | Codebase | Medium | Depends on deciding whether to keep Accept-Language negotiation | All four URL/locale combinations agree; en-locale render of `/` canonicalizes to `/` | Correct language targeting in GSC; fewer duplicate-URL impressions |
| 5 | Add `og:title`, `og:description`, `og:url`, `twitter:title`, `twitter:description`, and image alt tags to `PublicSeo` | High | Codebase | Low | Depends on canonical URL from action 4 | Each page has unique OG/Twitter tags; `?lang=en` OG URL includes the query | Better social CTR and fewer wrong-language shares |
| 6 | Convert the largest screenshots to WebP/AVIF; add width/height; remove `loading=lazy` from the first content image; add `fetchpriority=high` | High | Codebase | Medium | Unblocks LCP and image transfer | Homepage image transfer < 500 KB; page_checks clears image findings | Mobile LCP < 2.5 s on throttled 4G |
| 7 | Add 301 redirects for `/index.php`, trailing-slash variants, and `www.dikasir.web.id` | Medium | Hosting/DNS | Low | Unblocks URL consolidation | Each variant returns 301 to the canonical URL | Fewer duplicate URLs in crawl reports |
| 8 | Add immutable `Cache-Control` for `/build/assets`; set a short cache for public HTML if auth cookies allow | Medium | Hosting/DNS | Low | Unblocks repeat-visit performance | `curl -I` on a hashed asset returns `max-age=31536000, immutable` | Faster repeat visits; lower origin load |
| 9 | Publish `/llms.txt` and optionally a Content-Signal policy | Medium | Codebase | Low | Unblocks AI discovery; independent of SSR | `/llms.txt` 200 with H1 and Markdown links; Lighthouse llms.txt passes | AI fetchers can read the summary and links |
| 10 | Add Organization, BreadcrumbList, and FAQPage schema; enrich SoftwareApplication | Medium | Codebase | Low | Depends on verified facts only | Rich Results Test parses all nodes without errors | More entity understanding and FAQ eligibility |

## Strategic Investments — Weeks 2–8

| # | Action | Priority | Surface | Effort | Unblocks / Depends on | Verify / Falsify | Leading indicator |
|---|---|---|---|---|---|---|---|
| 11 | Enable Inertia SSR or prerender the five public pages so raw HTML contains title, description, canonical, hreflang, H1, and body copy | Critical | Codebase | High | Unblocks Google/Bing/AI/social non-JS indexing; depends on build/deploy support | `curl` without JS returns page-specific metadata and > 200 words; `agentic_check.py` server-rendered pass | Indexed pages and AI citations increase without JS dependence |
| 12 | Create a dedicated free-POS-for-UMKM landing page | High | Content/Codebase | Medium | Depends on SSR for full benefit | Page 200, unique metadata, in sitemap, indexed | Impressions for “aplikasi kasir gratis UMKM” |
| 13 | Create multi-branch/multi-warehouse and offline POS pages | High | Content/Codebase | Medium | Depends on feature proof and screenshots | Each page targets one intent and links to `/fitur` | Impressions for multi-cabang and offline queries |
| 14 | Publish an on-site documentation hub for the five core guides | High | Content | High | Depends on content migration from GitHub | Five docs return 200 on-site and are in the sitemap | Long-tail docs impressions and lower bounce |
| 15 | Publish comparison/alternatives pages (open source vs SaaS, Dikasir vs FreeKasir/Moka/Olsera) | High | Content | Medium | Depends on verified competitor facts | Comparison pages indexed and fact-checked | Rankings for “alternatif” and “vs” queries |
| 16 | Add an about/author page with project history, license, contact, and verified profiles | Medium | Content | Low | Unblocks E-E-A-T and entity consolidation | Page linked from footer and Person schema | Brand queries and referral traffic |
| 17 | Publish 6–10 operational guides (HPP, PPN 11%, stock opname, shift closing, choosing a POS) | Medium | Content | High | Depends on keyword priorities and internal links | Guides indexed and linked to product pages | Top-of-funnel impressions and assisted conversions |
| 18 | Add a demo page separate from `/login` | Medium | Content/Codebase | Medium | Depends on a safe demo environment | Demo page 200, no credentials in HTML, `/login` noindex | Demo CTA clicks without exposing credentials |
| 19 | Build consistent off-site profiles and link opportunities (GitHub, Threads, directories, open-source lists) | Medium | Off-Site Accounts | Medium | Depends on confirming ownership | Profiles use the same name, URL, license, and one-line description | Referring domains and brand mentions |
| 20 | Set up GSC/Bing monitoring for the five pages, five core queries, and the new landing pages | Medium | Off-site Accounts | Low | Depends on sitemap and verification | Reports show impressions, index status, and CWV | Early warning on regressions |

## Dependencies and sequencing

1. **Week 1:** actions 1–10. These are low-risk, mostly local changes.
2. **Weeks 2–3:** action 11 (SSR/prerender) first, then 12–15. Server-rendering makes the new pages verifiable by all crawlers.
3. **Weeks 4–6:** actions 16–19. Build authority and E-E-A-T after the technical base is stable.
4. **Ongoing:** action 20. Use GSC/Bing data to pick the next content page instead of guessing.

## 30-Day Recheck Protocol — 2027-01-03

### Technical checks

```bash
curl -s https://dikasir.web.id/ | grep -E '<title>|<h1|name="description"|rel="canonical"'
curl -s https://dikasir.web.id/fitur | grep -E '<title>|<h1|name="description"|rel="canonical"'
curl -I https://dikasir.web.id/sitemap.xml
curl -I https://dikasir.web.id/robots.txt
curl -I https://dikasir.web.id/llms.txt
curl -I https://dikasir.web.id/login
```

Success thresholds:

- Raw HTML contains page-specific title, description, canonical, hreflang, H1, and at least 200 words.
- `/sitemap.xml` returns 200 with five URLs and hreflang alternates.
- `robots.txt` contains the Sitemap line and private-path disallows.
- `/llms.txt` returns 200.
- `/login` returns `X-Robots-Tag: noindex` and no demo credentials.

### Tool checks

```bash
/home/arya/.agents/skills/seo/scripts/claude-seo run agentic_check.py https://dikasir.web.id/ --json
/home/arya/.agents/skills/seo/scripts/claude-seo run page_checks.py --url https://dikasir.web.id/fitur --json
```

Success thresholds:

- `agentic_check.py` reports `server-rendered` pass and `words_without_js > 200`.
- `page_checks.py` reports no duplicate title, no missing canonical, no short title, and no missing image dimensions.

### SERP and analytics checks

Re-run these five queries and record whether Dikasir appears:

1. `sistem kasir open source indonesia`
2. `aplikasi kasir open source`
3. `aplikasi kasir gratis UMKM`
4. `aplikasi kasir multi cabang gratis`
5. `software kasir toko gratis offline`

Success thresholds:

- Dikasir remains #1 or top 3 for the open-source category query.
- Dikasir enters the top 20 for at least one of the free-POS, multi-branch, or offline queries.
- GSC/Bing report the five public pages as indexed and `/login` as excluded.
- New landing pages have at least one impression in GSC.

### Rich Results and CWV

- Validate Organization, SoftwareApplication, BreadcrumbList, and FAQPage in Rich Results Test.
- Check mobile LCP < 2.5 s and CLS < 0.1 once field data is available.
- Re-run the image transfer check: homepage images should be under 500 KB.

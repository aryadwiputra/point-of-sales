# Dikasir SEO Audit — dikasir.web.id

**Audit date:** 2026-12-04  
**Health score:** **52 / 100**  
**Business type:** Open-source, self-hosted POS / business application for Indonesian UMKM  
**Primary market:** Indonesia (Bahasa Indonesia first, English second)

## Executive verdict

Dikasir already earns attention where the query matches its open-source identity: it is **#1 for “sistem kasir open source indonesia”** and **#8 for “aplikasi kasir open source”** in the WebSearch spot checks. The product story, feature depth, and GitHub proof are strong.

The technical foundation is the bottleneck. The public site is a client-rendered JavaScript shell: raw HTML contains only `<title>Dikasir</title>` and no description, canonical, H1, or body copy. Google may render it; Bing, AI fetchers, and social crawlers generally will not. There is no sitemap, the language signals contradict each other, and the login page is indexable with demo credentials.

The single biggest lever is **server-rendering the five public pages** (Inertia SSR or prerender). After that, **publish a sitemap**, **make `?lang` the only language source**, and **fix per-page metadata**. Those four changes address most of the gap between “a strong GitHub project” and “a search-optimized product site.”

## Coverage and data limitations

| Item | Result |
|---|---|
| Public pages manually rendered | 5: `/`, `/fitur`, `/dokumentasi`, `/roadmap`, `/kontribusi` |
| Raw HTML pages checked | 5 public pages + `/login` |
| Bundled crawler pages | 1 (navigation is client-rendered) |
| Sitemap URLs found | 0 (`/sitemap.xml` → 404) |
| AI discovery files | robots.txt 200; `/llms.txt` 404; `/.well-known/ai-catalog.json` 404 |
| Tools used | Playwright renderer, page_checks, content_quality, transport_check, agentic_check, local Lighthouse 13.5.0, Puppeteer lab metrics, WebSearch, Common Crawl graph |
| Unavailable | Google Search Console, GA4, CrUX, DataForSEO, PageSpeed Insights API (daily quota), Common Crawl entry (domain not found) |

No GSC/GA4/CrUX credentials were available, so clicks, impressions, field Core Web Vitals, and exact positions are unmeasured. WebSearch observations are point-in-time and location/model dependent.

## Weighted score breakdown

| Category | Weight | Score | Weighted points | Takeaway |
|---|---:|---:|---:|---|
| Technical SEO | 22% | 45 | 9.90 | HTTPS and headers are solid; crawlability and language handling are not. |
| Content Quality | 23% | 59 | 13.57 | Strong product copy, but only five indexable pages and no BOFU use-case coverage. |
| On-Page SEO | 20% | 50 | 10.00 | Titles and H1s exist after JS, but duplicate branding, static OG tags, and client-only canonicals weaken them. |
| Schema / Structured Data | 10% | 68 | 6.80 | Valid baseline; missing Organization, breadcrumbs, FAQPage, and richer SoftwareApplication fields. |
| Performance (CWV) | 10% | 50 | 5.00 | Lab LCP/CLS are acceptable; 3.5 MB transfer and 2.7 MB images are not. |
| AI Search Readiness | 10% | 35 | 3.50 | AI crawlers are allowed but receive a one-word shell; no llms.txt or Markdown delivery. |
| Images | 5% | 55 | 2.75 | Alt text is complete; dimensions, responsive formats, and weight are missing. |
| **Total** | **100%** |  | **51.52 → 52** |  |

## What is already working

- **HTTPS is enforced** with a single 301 from `http://` to `https://`.
- **TLS 1.3** certificate is valid for `dikasir.web.id`; HSTS is present with `includeSubDomains`.
- **robots.txt is reachable**, unknown URLs return real 404s, protected routes redirect, and `/api/v1/products` returns 401 JSON.
- **Security headers** include `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`.
- **Rendered page copy is specific and useful**: the homepage runs 807–884 words, features 485–498, docs 314–333, roadmap 707–726, contributing 230–241.
- **Every public page has exactly one H1** after rendering; all homepage and features images have non-empty alt text.
- **Schema is valid**: WebSite + Person + SoftwareApplication, with AGPL-3.0, codeRepository, and a zero-price IDR offer.
- **Open-source authority is real**: #1 for the open-source category query and a visible GitHub repository with 200+ stars.

## Keyword opportunities

Data source: **WebSearch (zero-paid-tool fallback)**. Monthly volume, difficulty score, and exact position are unmeasured; numeric fields are intentionally null. “Observed” means a single WebSearch spot check, not a rank tracker.

| Keyword | Intent | Est. difficulty | Opportunity | SERP observation | Target |
|---|---|---|---|---|---|
| sistem kasir open source indonesia | Commercial | Low | High | Observed #1 | `/` |
| aplikasi kasir open source | Commercial | Medium | High | Observed #8 | `/fitur` + new open-source page |
| aplikasi kasir gratis UMKM | Commercial | High | High | Not in top 10 | new `/aplikasi-kasir-gratis-umkm` |
| aplikasi kasir gratis | Commercial | High | High | Not measured | same free-POS page |
| aplikasi kasir multi cabang gratis | Commercial | High | Medium | Not in top 10 | new multi-branch page |
| aplikasi kasir multi gudang | Commercial | Medium | High | Not measured | multi-warehouse page |
| aplikasi kasir offline | Commercial | Medium | High | Not measured | offline page |
| software kasir toko gratis offline | Commercial | High | Medium | Not in top 10 | new toko/offline page |
| aplikasi kasir warung | Commercial | High | Medium | Not measured | new warung page |
| kasir UMKM | Commercial | High | Medium | Not measured | `/` |
| sistem kasir toko | Commercial | High | Medium | Not measured | `/fitur` |
| aplikasi kasir laravel | Informational | Low | Medium | Not measured | developer page |
| source code aplikasi kasir | Informational | Low | Medium | Not measured | GitHub + source-code page |
| aplikasi kasir gratis tanpa langganan | Commercial | Medium | High | Not measured | free-POS page |
| aplikasi kasir dengan WhatsApp | Commercial | Low | Medium | Not measured | WhatsApp integration page |
| laporan penjualan otomatis | Informational | Medium | Low | Not measured | reports section + guide |
| manajemen stok multi gudang | Informational | Medium | Medium | Not measured | multi-warehouse guide |
| harga aplikasi kasir | Commercial | High | Low | Not measured | free/self-hosted cost explainer |

## PAA and question opportunities

Source: **Question-mining fallback** (live Google PAA box was not exposed in WebSearch). Questions marked “answered” already exist in visible copy; the rest are content gaps.

| Question | Funnel | Answered on site? | Target |
|---|---|---|---|
| Apakah Dikasir benar-benar gratis? | BOFU | Yes | `/` |
| Bisakah Dikasir dipakai untuk bisnis multi-cabang? | MOFU | Yes | `/fitur` |
| Apa yang terjadi kalau internet toko mati? | MOFU | Yes | `/fitur` |
| Apa saja yang dibutuhkan untuk instalasi Dikasir? | MOFU | Yes | `/dokumentasi` |
| Apa perbedaan aplikasi kasir open source dan SaaS? | MOFU | No | new comparison page |
| Aplikasi kasir apa yang cocok untuk warung? | BOFU | No | new warung page |
| Apakah Dikasir tersedia di Android? | MOFU | No | `/fitur` answer block |
| Bagaimana cara memilih aplikasi kasir untuk UMKM? | TOFU | No | new guide |

## Competitor snapshot and content gaps

Selection method: top organic results for “aplikasi kasir gratis UMKM”, “aplikasi kasir multi cabang gratis”, and “software kasir toko gratis offline” (WebSearch, 2026-12-04). Competitors: **freekasir.com**, **klikkasir.id**, **merbabupos.com**.

| Dimension | Dikasir | Competitors | Winner |
|---|---|---|---|
| Dedicated free-POS-for-UMKM landing page | No; homepage and `/fitur` only | All three have dedicated commercial pages | Competitors |
| Use-case or industry segmentation | No dedicated pages | KlikKasir segments fashion/apotek/salon; MerbabuPOS targets multi-cabang | Competitors |
| Open-source proof and license | Strong: AGPL-3.0, GitHub, 200+ stars | Not open source on audited pages | Dikasir |
| On-site documentation and guides | Docs link out to GitHub | Help centers, blogs, guides on-site | Competitors |
| Multi-branch and offline positioning | A feature section on `/fitur` | MerbabuPOS and Kasmini lead with these use cases | Competitors |
| Structured data | Valid SoftwareApplication + Person + WebSite | Not verified in this audit | Dikasir baseline |

**Highest-priority content gaps**

1. **Free POS for UMKM landing page** — Dikasir is absent from the top 10; competitors own the query.
2. **Multi-branch / multi-warehouse page** — the product has the proof, but no URL targets the intent.
3. **Offline POS page** — offline is a differentiator buried in a section.
4. **On-site documentation hub** — the actual guides are on GitHub and cannot rank for site queries.
5. **Comparison / alternatives pages** — the SERP is listicle- and SaaS-comparison-shaped.
6. **About/author page** — trust is limited to a footer credit and Person schema.
7. **Operational guides** — HPP, PPN, stock opname, shift closing, and choosing a POS.
8. **Demo page separate from login** — the current demo path is an indexable login page.

## AI / agentic readiness and entity consistency

| Check | Result |
|---|---|
| Lighthouse Agentic Browsing | **2/2** counted audits passed (accessibility tree, CLS) |
| Server-rendered content | **Fail**: `words_without_js=1`, `js_shell_marker=true` |
| `/llms.txt` | Missing (404) |
| Markdown delivery | Missing |
| AI crawler access | Allowed by wildcard; no named groups or Content-Signal |
| `/.well-known/ai-catalog.json` | 404; not applicable without agent resources |
| WebMCP | No forms/tools registered; not applicable for a marketing page |

**Search & Entity Grounding Check (WebSearch Proxy)**

| Query | Appeared | Domain cited | Notes |
|---|---|---|---|
| sistem kasir open source indonesia | Yes | Yes | #1; snippet showed “MIT License” in one query, contradicting AGPL-3.0 |
| aplikasi kasir open source | Yes | Yes | #8 |
| aplikasi kasir gratis UMKM | No | No | FreeKasir, KlikKasir, Bisakasir dominate |
| aplikasi kasir multi cabang gratis | No | No | MerbabuPOS, KULA POS, Clyve POS dominate |
| software kasir toko gratis offline | No | No | Kasmini, FreeKasir, MerbabuPOS dominate |

**Off-site entity matrix**

| Platform | URL | Name match | Facts | Note |
|---|---|---|---|---|
| GitHub | github.com/aryadwiputra/point-of-sales | Exact | Aligned | README uses `dikasir.web.id/api/v1` and states AGPL-3.0 |
| Author site | aryadwip.com | Exact | Aligned | Linked from Person schema and footer |
| Threads | threads.com/@aryadwiiptr/post/DdLNIOdjwlA | Split | Aligned | Public post names the site and repo; ownership should be confirmed before `sameAs` |

**Fact contradiction:** a WebSearch snippet says “MIT License” while the site, README, LICENSE, and JSON-LD say GNU AGPL-3.0. Request reindexing and check the cached snippet.

## Top inline copy-paste fixes

### 1. Stop duplicating the brand in titles

`resources/js/app.jsx`

```js
title: (title) => (title.includes("Dikasir") ? title : `${title} - ${appName}`),
```

### 2. Make social metadata per page

`resources/js/Components/Public/PublicSeo.jsx`

```jsx
<meta head-key="og:title" property="og:title" content={title} />
<meta head-key="og:description" property="og:description" content={description} />
<meta head-key="og:url" property="og:url" content={canonical} />
<meta head-key="twitter:title" name="twitter:title" content={title} />
<meta head-key="twitter:description" name="twitter:description" content={description} />
<meta head-key="og:image:alt" property="og:image:alt" content="Dikasir POS dashboard" />
<meta head-key="twitter:image:alt" name="twitter:image:alt" content="Dikasir POS dashboard" />
```

### 3. Make `?lang` the only language source

`app/Http/Middleware/SetLocale.php` — read `$request->query('lang')` before session/cookie/Accept-Language, default to `id`, and use the same value for `<html lang>`, `og:locale`, JSON-LD `inLanguage`, canonical, and hreflang. Do not let `navigator.language` change the canonical.

### 4. Noindex the login page

`resources/js/Pages/Auth/Login.jsx`

```jsx
<Head title={t("auth.login.title")}>
    <meta name="robots" content="noindex, nofollow" />
</Head>
```

Also send `X-Robots-Tag: noindex, nofollow` for `/login` and any auth/token route.

### 5. Publish sitemap and robots

Copy `fixes/sitemap.xml` to `public/sitemap.xml` and `fixes/03-robots.txt` to `public/robots.txt`. Submit the sitemap in Google Search Console and Bing Webmaster Tools.

## Category findings

### Technical SEO — 45/100

- **Critical:** raw HTML is a JS shell; no title, description, canonical, H1, or body copy.
- **High:** `/sitemap.xml` 404 and no `Sitemap:` in robots.txt.
- **High:** Accept-Language, `?lang`, and client i18n produce contradictory `lang`, `og:locale`, `inLanguage`, canonical, and hreflang; no `Vary: Accept-Language`.
- **High:** `/login` is indexable and renders demo emails plus password `password`.
- **Medium:** `/index.php` and `/fitur/` return 200; `www.dikasir.web.id` does not resolve; robots allows `/api/`, `/dashboard`, `/share/`, `/portal/`, `/dine/`.
- **Low:** CSP is report-only; cookies lack `Secure`.

### Content Quality — 59/100

- Strong product-specific copy and a useful five-question FAQ.
- Only five indexable pages; no free-POS, multi-branch, offline, warung, comparison, docs, blog, or about pages.
- Documentation is a link directory to GitHub; the guides themselves cannot rank.
- `content_quality.py` scored 94/93; the “repetitive” flag came from inline scripts, not the visible copy.

### On-Page SEO — 50/100

- Every public title duplicates “Dikasir”: `Fitur Lengkap — Dikasir - Dikasir`.
- Canonical and hreflang exist only after JS; an en-locale render of `/` canonicalizes to `/?lang=en` while hreflang says `/` is Indonesian.
- All pages share the homepage `og:title`, `og:description`, and Twitter tags; `og:url` drops `?lang`.
- Roadmap title is 27 characters; docs/roadmap descriptions are under 120 characters.
- Features H1 omits “aplikasi kasir/POS”, although the title and body include it.

### Schema / Structured Data — 68/100

- Valid WebSite + Person + SoftwareApplication baseline.
- No Organization, BreadcrumbList, or FAQPage.
- `inLanguage` can contradict `<html lang>` and `og:locale`.
- SoftwareApplication lacks description, screenshot, featureList, and softwareHelp.
- Correctly avoids aggregateRating/review without real review data.

### Performance (CWV) — 50/100

- Lab LCP 508 ms mobile / 592 ms desktop; CLS 0 mobile / 0.0752 desktop (unthrottled local run).
- Mobile transfer ~3.5 MB; images ~2.7 MB; `revamp-pos.png` 1.3 MB and `02-pos-checkout.png` 853 KB.
- Main JS 535 KB + CSS 109 KB; no `Cache-Control` on `/build/assets`; public HTML is `no-cache, private`.
- First content image is lazy-loaded; all images lack width/height.
- Two Google Font families with many weights; Ziggy inlines all routes into public HTML.

### AI Search Readiness — 35/100

- AI crawlers are allowed, but they receive the JS shell.
- No `llms.txt`, no Markdown delivery, no Content-Signal.
- Agentic fraction 2/2, but the content itself is not fetchable without JS.
- Strong raw material for citability: clear H1s, FAQ answers, license, and feature proof.

### Images — 55/100

- Alt text is complete and meaningful.
- 42 PNGs; oversized screenshots dominate transfer.
- No width/height, no srcset/sizes, no image sitemap.
- OG image is correctly 1200×630.

## Limitations

- No GSC, GA4, CrUX, or DataForSEO; field CWV, impressions, clicks, and exact positions are unmeasured.
- PageSpeed Insights API returned a daily quota error; only local Lighthouse 13.5.0 (agentic category) and Puppeteer lab metrics were used.
- The bundled crawler found one page because navigation is client-rendered; the five public pages were manually rendered.
- Common Crawl did not contain `dikasir.web.id`; backlink/authority metrics are unavailable.
- WebSearch spot checks are directional, not a rank tracker.

## 30-day recheck

Target: **2027-01-03**.

1. `curl` raw HTML of all five public pages; confirm page-specific title, description, canonical, hreflang, H1, and body copy without JS.
2. Run `agentic_check.py`; confirm server-rendered pass and `words_without_js > 200`.
3. Run `page_checks.py`; confirm no duplicate titles, missing canonicals, short titles, or missing image dimensions.
4. Fetch `/sitemap.xml`, `/robots.txt`, `/llms.txt`; confirm 200 and correct content types.
5. Re-run the five WebSearch queries; record whether Dikasir appears for free-POS, multi-branch, and offline.
6. Validate entity and SoftwareApplication JSON-LD in Rich Results Test.
7. Check GSC/Bing coverage for the five public pages and confirm `/login` is excluded.

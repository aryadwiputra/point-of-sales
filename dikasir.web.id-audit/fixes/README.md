# Dikasir SEO Fix Kit

Deploy these files with the corresponding code changes. Verify each item in the order below.

## 1. Critical indexability

1. Replace `public/robots.txt` with `03-robots.txt`.
2. Add `sitemap.xml` to `public/` and expose it at `https://dikasir.web.id/sitemap.xml`.
3. Add `noindex, nofollow` to `/login` and remove the demo-account block from production. Add `X-Robots-Tag: noindex` for auth and token pages.
4. Add 301 redirects from `/index.php` to `/`, trailing-slash variants to the canonical path, and `www.dikasir.web.id` to `dikasir.web.id`.

## 2. Server-rendered SEO

The public pages currently ship as a JavaScript shell. Enable Inertia SSR or prerender the five public pages so the raw HTML contains the title, meta description, canonical, hreflang, H1, and body copy. Verify with:

```bash
curl -s https://dikasir.web.id/fitur | grep -E '<title>|<h1|name="description"|rel="canonical"'
```

The command must return page-specific values without executing JavaScript.

## 3. Language and canonical

Make `?lang` the only language source for public pages:

- Base URL: Indonesian.
- `?lang=en`: English.
- Default `x-default`: Indonesian base URL.

Set `html lang`, `og:locale`, JSON-LD `inLanguage`, canonical, and hreflang from the same value. Remove `navigator`/`Accept-Language` detection for public marketing pages, or add `Vary: Accept-Language` if negotiation is intentional.

## 4. Metadata

Use `04-titles-and-descriptions.csv` for the five public pages in both languages. Change the Inertia title callback so `- Dikasir` is appended only when the title does not already contain the brand.

Add these tags to `PublicSeo` with `head-key` values so they replace the server defaults:

- `og:title`
- `og:description`
- `og:url` (use the canonical URL, including `?lang=en`)
- `twitter:title`
- `twitter:description`
- `og:image:alt`
- `twitter:image:alt`

## 5. Schema

Merge `01-entity-schema.jsonld` and `02-software-schema.jsonld` into the existing `@graph`. Keep the existing `SoftwareApplication` facts and add only verified fields. Add `FAQPage` from the visible five FAQs and `BreadcrumbList` on the four subpages.

## 6. Images and caching

- Convert the largest PNG screenshots to WebP/AVIF.
- Add `srcset`/`sizes` and explicit `width`/`height`.
- Remove `loading="lazy"` from the first content image and add `fetchpriority="high"`.
- Apply `06-cache-headers.conf` to the Nginx server block.

## 7. AI discovery

Publish `03-llms.txt` at `https://dikasir.web.id/llms.txt`. Optionally add Markdown alternates and a Content-Signal policy to robots.txt.

## Verification

```bash
curl -I https://dikasir.web.id/sitemap.xml
curl -I https://dikasir.web.id/robots.txt
curl -I https://dikasir.web.id/llms.txt
curl -s https://dikasir.web.id/login | grep -i 'noindex'
curl -s https://dikasir.web.id/fitur | grep -E '<title>|<h1|name="description"|rel="canonical"'
```

Then run:

```bash
php artisan test
vendor/bin/pint
npm run lint
npm run build
```

## TO CONFIRM

- Whether the Threads account `@aryadwiiptr` is owned by the maintainer and may be added to `Person.sameAs`.
- Whether a LinkedIn or X profile should be added to `Organization.sameAs`.
- Whether the production instance is intended to expose demo accounts. If yes, keep them out of the index and prefer a separate demo host.

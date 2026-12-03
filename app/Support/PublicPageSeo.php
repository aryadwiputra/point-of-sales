<?php

namespace App\Support;

class PublicPageSeo
{
    /**
     * Build server-side SEO metadata for a public marketing page.
     *
     * @return array{
     *     title: string,
     *     description: string,
     *     locale: string,
     *     ogLocale: string,
     *     ogLocaleAlternate: string,
     *     canonical: string,
     *     alternates: array{id: string, en: string, 'x-default': string},
     *     image: string,
     *     imageWidth: int,
     *     imageHeight: int,
     *     imageAlt: string,
     *     schema: array<string, mixed>
     * }
     */
    public static function for(string $page): array
    {
        $locale = in_array(app()->getLocale(), ['id', 'en'], true) ? app()->getLocale() : 'id';
        $path = match ($page) {
            'home' => '/',
            'features' => '/fitur',
            'documentation' => '/dokumentasi',
            'roadmap' => '/roadmap',
            'contributing' => '/kontribusi',
        };

        $site = rtrim(url('/'), '/');
        $base = $path === '/' ? $site.'/' : $site.$path;
        $canonical = $locale === 'en' ? $base.'?lang=en' : $base;
        $translationKey = "seo.pages.{$page}";

        return [
            'title' => __("{$translationKey}.title"),
            'description' => __("{$translationKey}.description"),
            'locale' => $locale,
            'ogLocale' => $locale === 'en' ? 'en_US' : 'id_ID',
            'ogLocaleAlternate' => $locale === 'en' ? 'id_ID' : 'en_US',
            'canonical' => $canonical,
            'alternates' => [
                'id' => $base,
                'en' => $base.'?lang=en',
                'x-default' => $base,
            ],
            'image' => $site.'/images/og-image.png',
            'imageWidth' => 1200,
            'imageHeight' => 630,
            'imageAlt' => __('seo.image_alt'),
            'schema' => self::schema($locale),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function schema(string $locale): array
    {
        $site = rtrim(url('/'), '/').'/';
        $authorId = $site.'#author';

        return [
            '@'.'context' => 'https://schema.org',
            '@graph' => [
                [
                    '@type' => 'WebSite',
                    '@id' => $site.'#website',
                    'name' => 'Dikasir',
                    'url' => $site,
                    'inLanguage' => $locale,
                    'publisher' => ['@id' => $authorId],
                ],
                [
                    '@type' => 'Person',
                    '@id' => $authorId,
                    'name' => 'Arya Dwi Putra',
                    'url' => 'https://aryadwip.com',
                    'sameAs' => ['https://github.com/aryadwiputra'],
                ],
                [
                    '@type' => 'SoftwareApplication',
                    'name' => 'Dikasir',
                    'applicationCategory' => 'BusinessApplication',
                    'operatingSystem' => 'Web',
                    'url' => $site,
                    'author' => ['@id' => $authorId],
                    'creator' => ['@id' => $authorId],
                    'codeRepository' => 'https://github.com/aryadwiputra/point-of-sales',
                    'license' => 'https://www.gnu.org/licenses/agpl-3.0.html',
                    'offers' => [
                        '@type' => 'Offer',
                        'price' => '0',
                        'priceCurrency' => 'IDR',
                    ],
                ],
            ],
        ];
    }
}

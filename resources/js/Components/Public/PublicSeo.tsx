/* eslint-disable react/no-unknown-property -- Inertia's Head uses head-key for deduplication */
import { Head, usePage } from "@inertiajs/react";

export default function PublicSeo() {
    const { props } = usePage();
    const seo = props.seo;

    // The server already rendered the authoritative head tags in app.blade.php.
    // Client-side Head keeps them in sync during Inertia navigation.
    if (typeof window === "undefined" || !seo) {
        return null;
    }

    return (
        <Head>
            <title>{seo.title}</title>
            <meta head-key="robots" name="robots" content="index, follow" />
            <meta head-key="description" name="description" content={seo.description} />
            <meta head-key="og:site_name" property="og:site_name" content="Dikasir" />
            <meta head-key="og:title" property="og:title" content={seo.title} />
            <meta
                head-key="og:description"
                property="og:description"
                content={seo.description}
            />
            <meta head-key="og:type" property="og:type" content="website" />
            <meta head-key="og:url" property="og:url" content={seo.canonical} />
            <meta head-key="og:locale" property="og:locale" content={seo.ogLocale} />
            <meta
                head-key="og:locale:alternate"
                property="og:locale:alternate"
                content={seo.ogLocaleAlternate}
            />
            <meta head-key="og:image" property="og:image" content={seo.image} />
            <meta
                head-key="og:image:width"
                property="og:image:width"
                content={String(seo.imageWidth)}
            />
            <meta
                head-key="og:image:height"
                property="og:image:height"
                content={String(seo.imageHeight)}
            />
            <meta head-key="og:image:alt" property="og:image:alt" content={seo.imageAlt} />
            <meta head-key="twitter:card" name="twitter:card" content="summary_large_image" />
            <meta head-key="twitter:title" name="twitter:title" content={seo.title} />
            <meta
                head-key="twitter:description"
                name="twitter:description"
                content={seo.description}
            />
            <meta head-key="twitter:image" name="twitter:image" content={seo.image} />
            <meta
                head-key="twitter:image:alt"
                name="twitter:image:alt"
                content={seo.imageAlt}
            />
            <link head-key="canonical" rel="canonical" href={seo.canonical} />
            <link
                head-key="alternate-id"
                rel="alternate"
                hrefLang="id"
                href={seo.alternates.id}
            />
            <link
                head-key="alternate-en"
                rel="alternate"
                hrefLang="en"
                href={seo.alternates.en}
            />
            <link
                head-key="alternate-default"
                rel="alternate"
                hrefLang="x-default"
                href={seo.alternates["x-default"]}
            />
        </Head>
    );
}

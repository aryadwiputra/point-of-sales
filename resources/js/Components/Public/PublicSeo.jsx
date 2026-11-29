import { Head } from "@inertiajs/react";
import { useTranslation } from "react-i18next";

const OG_LOCALES = { id: "id_ID", en: "en_US" };

export default function PublicSeo({ titleKey, descriptionKey, path = "/" }) {
    const { t, i18n } = useTranslation("landing");
    const lang = (i18n.language || "id").split("-")[0];
    const altLang = lang === "id" ? "en" : "id";
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const base = `${origin}${path}`;
    const canonical = lang === "id" ? base : `${base}?lang=en`;
    const title = t(titleKey);
    const description = t(descriptionKey);

    return (
        <Head>
            <title>{title}</title>
            <meta head-key="description" name="description" content={description} />
            <meta head-key="og:locale" property="og:locale" content={OG_LOCALES[lang]} />
            <meta
                head-key="og:locale:alternate"
                property="og:locale:alternate"
                content={OG_LOCALES[altLang]}
            />
            <link head-key="canonical" rel="canonical" href={canonical} />
            <link head-key="alternate-id" rel="alternate" hrefLang="id" href={base} />
            <link
                head-key="alternate-en"
                rel="alternate"
                hrefLang="en"
                href={`${base}?lang=en`}
            />
            <link head-key="alternate-default" rel="alternate" hrefLang="x-default" href={base} />
        </Head>
    );
}
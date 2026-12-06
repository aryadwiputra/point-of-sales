import { useEffect } from "react";
import { Link, usePage } from "@inertiajs/react";
import { Trans, useTranslation } from "react-i18next";
import { IconBrandGithub, IconStar } from "@tabler/icons-react";
import { BrandLogo } from "@/Components/Brand/Logo";
import { LanguageMenu, ThemeToggle } from "@/Components/Public/PublicControls";

const GITHUB_URL = "https://github.com/aryadwiputra/point-of-sales";

const NAV_LINKS = [
    { labelKey: "nav.features", href: "/fitur" },
    { labelKey: "nav.docs", href: "/dokumentasi" },
    { labelKey: "nav.roadmap", href: "/roadmap" },
    { labelKey: "nav.contribute", href: "/kontribusi" },
];

const FOOTER_COLUMNS = [
    {
        titleKey: "footer.columnProduct",
        links: [
            { labelKey: "footer.linkFeatures", href: "/fitur" },
            { labelKey: "footer.linkWorkflow", href: "/#alur" },
            { labelKey: "footer.linkScreens", href: "/#screenshot" },
            { labelKey: "footer.linkInstall", href: "/#instalasi" },
        ],
    },
    {
        titleKey: "footer.columnResources",
        links: [
            { labelKey: "footer.linkDocs", href: "/dokumentasi" },
            { labelKey: "footer.linkRoadmap", href: "/roadmap" },
            { labelKey: "footer.linkContribute", href: "/kontribusi" },
            { labelKey: "footer.linkLicense", href: `${GITHUB_URL}/blob/main/LICENSE` },
        ],
    },
    {
        titleKey: "footer.columnCommunity",
        links: [
            { labelKey: "footer.linkGithub", href: GITHUB_URL },
            { labelKey: "footer.linkBugs", href: `${GITHUB_URL}/issues` },
            { labelKey: "footer.linkPrs", href: `${GITHUB_URL}/pulls` },
            { labelKey: "footer.linkReleases", href: `${GITHUB_URL}/releases` },
        ],
    },
];

const isInternal = (href) => href.startsWith("/") && !href.includes("#");

export default function PublicLayout({ children, active = "" }) {
    const { t } = useTranslation("landing");
    const { props } = usePage();
    const locale = props.seo?.locale || props.locale?.current || "id";

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
            {/* ============ NAVBAR ============ */}
            <nav className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 pt-3 sm:pt-4">
                <div className="max-w-7xl mx-auto rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl shadow-lg shadow-slate-900/5 dark:shadow-black/20">
                    <div className="px-4 sm:px-5 py-2.5 flex items-center gap-4">
                        <Link href="/" className="flex items-center shrink-0">
                            <BrandLogo height={38} />
                        </Link>

                        <div className="hidden md:flex items-center gap-1">
                            {NAV_LINKS.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`px-3 py-2 text-sm rounded-xl transition-colors ${
                                        active === link.href
                                            ? "text-primary-600 dark:text-primary-400 font-semibold bg-primary-50 dark:bg-primary-950/40"
                                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                                    }`}
                                >
                                    {t(link.labelKey)}
                                </Link>
                            ))}
                        </div>

                        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
                            <LanguageMenu />
                            <ThemeToggle />
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
                            >
                                <IconStar size={15} className="text-warning-400" />
                                {t("nav.star")}
                            </a>
                            <Link
                                href="/login"
                                className="hidden sm:inline px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-primary-500 transition-colors"
                            >
                                {t("nav.login")}
                            </Link>
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl hover:from-primary-600 hover:to-primary-700 shadow-lg shadow-primary-500/25 transition-all whitespace-nowrap"
                            >
                                {t("nav.getSource")}
                            </a>
                        </div>
                    </div>
                </div>
            </nav>

            {/* ============ CONTENT ============ */}
            <main className="flex-1 pt-[84px]">{children}</main>

            {/* ============ FOOTER ============ */}
            <footer className="px-4 sm:px-6 pb-6 pt-4">
                <div className="max-w-7xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl">
                    <div className="p-8 sm:p-10 grid grid-cols-2 md:grid-cols-12 gap-10">
                        <div className="col-span-2 md:col-span-6">
                            <BrandLogo height={38} />
                            <p className="mt-4 max-w-sm text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                {t("footer.tagline")}
                            </p>
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
                            >
                                <IconBrandGithub size={16} />
                                {t("footer.github")}
                            </a>
                        </div>

                        {FOOTER_COLUMNS.map((column) => (
                            <div key={column.titleKey} className="md:col-span-2">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                    {t(column.titleKey)}
                                </h3>
                                <ul className="mt-4 space-y-2.5">
                                    {column.links.map((link) =>
                                        isInternal(link.href) ? (
                                            <li key={link.labelKey}>
                                                <Link
                                                    href={link.href}
                                                    className="text-sm text-slate-500 dark:text-slate-400 hover:text-primary-500 transition-colors"
                                                >
                                                    {t(link.labelKey)}
                                                </Link>
                                            </li>
                                        ) : (
                                            <li key={link.labelKey}>
                                                <a
                                                    href={link.href}
                                                    target={link.href.startsWith("http") ? "_blank" : undefined}
                                                    rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                                                    className="text-sm text-slate-500 dark:text-slate-400 hover:text-primary-500 transition-colors"
                                                >
                                                    {t(link.labelKey)}
                                                </a>
                                            </li>
                                        )
                                    )}
                                </ul>
                            </div>
                        ))}
                    </div>

                    <div className="px-8 sm:px-10 py-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <p className="text-xs text-slate-500">
                            <Trans
                                i18nKey="footer.copyright"
                                ns="landing"
                                values={{ year: new Date().getFullYear() }}
                                components={{
                                    a: (
                                        <a
                                            href="https://aryadwip.com"
                                            target="_blank"
                                            rel="author noopener noreferrer"
                                            className="font-medium text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                        />
                                    ),
                                }}
                            />
                        </p>
                        <p className="text-xs text-slate-500">{t("footer.meta")}</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
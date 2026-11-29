import { Link } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import PublicLayout from "@/Layouts/PublicLayout";
import PublicSeo from "@/Components/Public/PublicSeo";
import { BrandLogo } from "@/Components/Brand/Logo";
import {
    IconShoppingCart,
    IconWallet,
    IconBuildingWarehouse,
    IconReceiptTax,
    IconChartBar,
    IconReportMoney,
    IconUsers,
    IconBrandWhatsapp,
    IconShieldLock,
    IconCloudOff,
    IconBrandGithub,
    IconStar,
    IconArrowRight,
    IconDeviceMobile,
    IconTerminal2,
    IconQrcode,
    IconApi,
    IconSettings,
    IconPackage,
    IconCashRegister,
    IconReceipt2,
    IconCircleCheck,
    IconCircleX,
    IconCheck,
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/aryadwiputra/point-of-sales";
const DOCS_URL = `${GITHUB_URL}/blob/main/docs/getting-started.md`;
const GALLERY_URL = `${GITHUB_URL}/blob/main/docs/screenshots.md`;

const stats = [
    { value: "200+", labelKey: "stats.stars" },
    { value: "44+", labelKey: "stats.features" },
    { value: "AGPL-3.0", labelKey: "stats.license" },
    { value: "8", labelKey: "stats.modules" },
];

const features = [
    { icon: IconShoppingCart, key: "pos" },
    { icon: IconWallet, key: "payment" },
    { icon: IconBuildingWarehouse, key: "warehouse" },
    { icon: IconReceiptTax, key: "tax" },
    { icon: IconChartBar, key: "reports" },
    { icon: IconReportMoney, key: "receivables" },
    { icon: IconUsers, key: "crm" },
    { icon: IconBrandWhatsapp, key: "whatsapp" },
    { icon: IconShieldLock, key: "rbac" },
    { icon: IconCloudOff, key: "offline" },
    { icon: IconQrcode, key: "dinein" },
    { icon: IconApi, key: "api" },
];

const workflowSteps = [
    { no: "01", icon: IconSettings, key: "workflow.setup" },
    { no: "02", icon: IconPackage, key: "workflow.stock" },
    { no: "03", icon: IconCashRegister, key: "workflow.sell" },
    { no: "04", icon: IconReceipt2, key: "workflow.lock" },
    { no: "05", icon: IconChartBar, key: "workflow.report" },
];

const techStack = [
    { name: "Laravel 13", logo: "/logos/tech/laravel.svg" },
    { name: "Inertia.js 3", logo: "/logos/tech/inertia.svg" },
    { name: "React 19", logo: "/logos/tech/react.svg" },
    { name: "Tailwind CSS", logo: "/logos/tech/tailwindcss.svg" },
    { name: "MySQL", logo: "/logos/tech/mysql.svg" },
    { name: "PWA", logo: "/logos/tech/pwa.svg" },
];

const screenshots = [
    { src: "/screenshots/01-dashboard.png", labelKey: "screenshots.dashboard", span: "col-span-2 row-span-2" },
    { src: "/screenshots/02-pos-checkout.png", labelKey: "screenshots.checkout" },
    { src: "/screenshots/06-stock-opnames.png", labelKey: "screenshots.opname" },
    { src: "/screenshots/12-receivables.png", labelKey: "screenshots.receivables" },
    { src: "/screenshots/15-sales-report.png", labelKey: "screenshots.report" },
];

const faqKeys = ["free", "branches", "offline", "install", "contribute"];

const quickStart = `git clone https://github.com/aryadwiputra/point-of-sales
cd point-of-sales
composer install
PUPPETEER_SKIP_DOWNLOAD=true npm install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link

# Jalankan server, queue, logs, dan Vite
composer run dev

# Buka http://localhost:8000 dan selesaikan wizard /setup`;

export default function Welcome() {
    const { t } = useTranslation("landing");
    const fits = t("workflow.fits", { returnObjects: true });
    const doesNotFit = t("workflow.doesNotFit", { returnObjects: true });

    return (
        <PublicLayout>
            <PublicSeo titleKey="meta.title" descriptionKey="meta.description" path="/" />

            {/* ============ HERO ============ */}
            <section className="pt-28 pb-16 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center max-w-4xl mx-auto">
                        <div className="flex justify-center mb-7">
                            <BrandLogo height={64} />
                        </div>
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 text-sm font-medium mb-6 border border-primary-100 dark:border-primary-900">
                            <IconBrandGithub size={16} />
                            {t("hero.badge")}
                        </div>

                        <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white leading-tight">
                            {t("hero.title")}
                            <span className="block mt-2 bg-gradient-to-r from-primary-500 to-primary-600 bg-clip-text text-transparent">
                                {t("hero.titleAccent")}
                            </span>
                        </h1>

                        <p className="mt-6 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                            {t("hero.desc")}
                        </p>

                        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-white bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl hover:from-primary-600 hover:to-primary-700 shadow-xl shadow-primary-500/30 transition-all flex items-center justify-center gap-2"
                            >
                                <IconStar size={20} />
                                {t("hero.ctaStar")}
                                <IconArrowRight size={18} />
                            </a>
                            <Link
                                href="/login"
                                className="w-full sm:w-auto px-8 py-4 text-base font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl hover:border-primary-300 dark:hover:border-primary-700 transition-all flex items-center justify-center gap-2"
                            >
                                <IconDeviceMobile size={20} />
                                {t("hero.ctaDemo")}
                            </Link>
                        </div>
                    </div>

                    {/* App preview */}
                    <div className="mt-16 relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-50 dark:from-slate-950 to-transparent z-10 pointer-events-none h-32 bottom-0 top-auto" />
                        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl bg-white dark:bg-slate-900">
                            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-3 flex items-center gap-2">
                                <div className="flex gap-2">
                                    <div className="w-3 h-3 rounded-full bg-red-400" />
                                    <div className="w-3 h-3 rounded-full bg-yellow-400" />
                                    <div className="w-3 h-3 rounded-full bg-green-400" />
                                </div>
                                <div className="flex-1 text-center text-xs text-slate-500">
                                    dikasir.web.id
                                </div>
                            </div>
                            <img
                                src="/media/revamp-pos.png"
                                alt="Preview POS Dikasir"
                                className="w-full"
                                loading="lazy"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* ============ STATS ============ */}
            <section className="py-12 px-6 border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
                <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
                    {stats.map((stat) => (
                        <div key={stat.labelKey} className="text-center">
                            <div className="text-3xl md:text-4xl font-extrabold text-primary-600 dark:text-primary-400">
                                {stat.value}
                            </div>
                            <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                {t(stat.labelKey)}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ============ SCREENSHOTS ============ */}
            <section id="screenshot" className="py-20 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-14">
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
                            {t("screenshots.title")}
                        </h2>
                        <p className="mt-4 text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                            {t("screenshots.desc")}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 auto-rows-[140px] md:auto-rows-[180px]">
                        {screenshots.map((shot) => (
                            <div
                                key={shot.src}
                                className={`${shot.span || ""} relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 group`}
                            >
                                <img
                                    src={shot.src}
                                    alt={t(shot.labelKey)}
                                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                                    loading="lazy"
                                />
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
                                    <span className="text-xs font-medium text-white">
                                        {t(shot.labelKey)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="text-center mt-8">
                        <a
                            href={GALLERY_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
                        >
                            {t("screenshots.gallery")}
                            <IconArrowRight size={16} />
                        </a>
                    </div>
                </div>
            </section>

            {/* ============ WORKFLOW ============ */}
            <section id="alur" className="py-20 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
                            {t("workflow.title")}
                        </h2>
                        <p className="mt-4 text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                            {t("workflow.desc")}
                        </p>
                    </div>

                    <div className="relative">
                        <div
                            aria-hidden="true"
                            className="hidden lg:block absolute left-5 right-5 top-5 h-px bg-gradient-to-r from-transparent via-primary-500/35 to-transparent"
                        />
                        <ol className="grid gap-10 lg:grid-cols-5 lg:gap-6">
                            {workflowSteps.map((step) => (
                                <li key={step.no} className="relative">
                                    <div className="flex items-center gap-3 mb-4">
                                        <span className="relative z-10 w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white text-sm font-bold flex items-center justify-center shadow-lg shadow-primary-500/25">
                                            {step.no}
                                        </span>
                                        <step.icon
                                            size={22}
                                            className="text-primary-600 dark:text-primary-400"
                                        />
                                    </div>
                                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                                        {t(`${step.key}.title`)}
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                        {t(`${step.key}.desc`)}
                                    </p>
                                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                                        <span className="font-semibold text-primary-600 dark:text-primary-400">
                                            {t("workflow.resultLabel")}:
                                        </span>{" "}
                                        {t(`${step.key}.result`)}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 mt-16">
                        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <IconCircleCheck
                                    size={20}
                                    className="text-emerald-600 dark:text-emerald-400"
                                />
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    {t("workflow.fitsTitle")}
                                </h3>
                            </div>
                            <ul className="space-y-3">
                                {fits.map((item) => (
                                    <li key={item} className="flex gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                                        <IconCheck
                                            size={16}
                                            className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                                        />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/20 p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <IconCircleX
                                    size={20}
                                    className="text-rose-600 dark:text-rose-400"
                                />
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    {t("workflow.doesNotFitTitle")}
                                </h3>
                            </div>
                            <ul className="space-y-3">
                                {doesNotFit.map((item) => (
                                    <li key={item} className="flex gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                                        <span className="mt-[7px] w-1.5 h-1.5 shrink-0 rounded-full bg-rose-500" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <p className="text-center mt-8 text-sm text-slate-500 dark:text-slate-400">
                        {t("workflow.detailPrefix")}{" "}
                        <Link
                            href="/dokumentasi"
                            className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
                        >
                            {t("workflow.detailDocs")}
                        </Link>{" "}
                        {t("workflow.detailOr")}{" "}
                        <Link
                            href="/fitur"
                            className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
                        >
                            {t("workflow.detailFeatures")}
                        </Link>
                        .
                    </p>
                </div>
            </section>

            {/* ============ FEATURES ============ */}
            <section id="fitur" className="py-20 px-6 bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
                            {t("features.title")}
                        </h2>
                        <p className="mt-4 text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                            {t("features.desc")}
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((feature) => (
                            <div
                                key={feature.key}
                                className="group p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 hover:border-primary-200 dark:hover:border-primary-800 hover:shadow-lg hover:shadow-primary-500/5 transition-all"
                            >
                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                    <feature.icon size={24} className="text-white" />
                                </div>
                                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                                    {t(`features.${feature.key}.title`)}
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                    {t(`features.${feature.key}.desc`)}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="text-center mt-10">
                        <Link
                            href="/fitur"
                            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-950/40 transition-colors"
                        >
                            {t("features.cta")}
                            <IconArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ============ TECH STACK ============ */}
            <section className="py-16 px-6">
                <div className="max-w-4xl mx-auto text-center">
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
                        {t("tech.title")}
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 mb-10">
                        {t("tech.desc")}
                    </p>
                    <div className="flex flex-wrap justify-center gap-4">
                        {techStack.map((tech) => (
                            <div
                                key={tech.name}
                                className="flex items-center gap-3 px-5 py-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700"
                            >
                                <img
                                    src={tech.logo}
                                    alt=""
                                    aria-hidden="true"
                                    loading="lazy"
                                    className="h-6 w-6 object-contain"
                                />
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {tech.name}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ============ INSTALLATION ============ */}
            <section id="instalasi" className="py-20 px-6 bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
                            {t("install.title")}
                        </h2>
                        <p className="mt-4 text-slate-600 dark:text-slate-400">
                            {t("install.desc")}
                        </p>
                    </div>

                    <div className="bg-slate-900 dark:bg-slate-800 rounded-2xl p-6 overflow-hidden">
                        <div className="flex items-center gap-2 mb-4">
                            <IconTerminal2 size={16} className="text-slate-500" />
                            <span className="text-xs font-mono text-slate-500">bash</span>
                        </div>
                        <pre className="text-sm text-slate-300 font-mono overflow-x-auto leading-relaxed">
                            {quickStart}
                        </pre>
                    </div>

                    <div className="mt-6 text-center">
                        <a
                            href={DOCS_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
                        >
                            {t("install.docs")}
                            <IconArrowRight size={16} />
                        </a>
                    </div>
                </div>
            </section>

            {/* ============ DEMO ============ */}
            <section className="py-16 px-6">
                <div className="max-w-3xl mx-auto">
                    <div className="rounded-2xl border border-primary-200 dark:border-primary-900 bg-primary-50/50 dark:bg-primary-950/30 p-8 text-center">
                        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                            {t("demo.title")}
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 mb-6">
                            {t("demo.desc")}
                        </p>
                        <Link
                            href="/setup"
                            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-2xl hover:from-primary-600 hover:to-primary-700 shadow-lg shadow-primary-500/25 transition-all"
                        >
                            {t("demo.cta")}
                            <IconArrowRight size={18} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ============ FAQ ============ */}
            <section id="faq" className="py-20 px-6 bg-white dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
                            {t("faq.title")}
                        </h2>
                    </div>
                    <div className="space-y-4">
                        {faqKeys.map((key) => (
                            <details
                                key={key}
                                className="group rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 open:shadow-md transition-all"
                            >
                                <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none">
                                    <span className="font-medium text-slate-900 dark:text-white">
                                        {t(`faq.${key}.q`)}
                                    </span>
                                    <span className="text-primary-500 group-open:rotate-45 transition-transform text-lg">
                                        +
                                    </span>
                                </summary>
                                <p className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                    {t(`faq.${key}.a`)}
                                </p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            {/* ============ CTA ============ */}
            <section className="py-20 px-6">
                <div className="max-w-4xl mx-auto">
                    <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-3xl p-12 text-center text-white">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            {t("cta.title")}
                        </h2>
                        <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
                            {t("cta.desc")}
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-600 font-semibold rounded-2xl hover:bg-slate-50 transition-colors"
                            >
                                <IconBrandGithub size={20} />
                                {t("cta.star")}
                            </a>
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-2 px-8 py-4 border border-white/40 text-white font-semibold rounded-2xl hover:bg-white/10 transition-colors"
                            >
                                {t("cta.demo")}
                                <IconArrowRight size={18} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
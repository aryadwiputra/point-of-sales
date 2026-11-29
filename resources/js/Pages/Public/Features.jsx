import { useTranslation } from "react-i18next";
import PublicLayout from "@/Layouts/PublicLayout";
import PublicSeo from "@/Components/Public/PublicSeo";
import {
    IconShoppingCart,
    IconBuildingWarehouse,
    IconTruckDelivery,
    IconReportMoney,
    IconUsers,
    IconChartBar,
    IconShieldLock,
    IconCreditCard,
    IconCheck,
    IconArrowRight,
    IconQrcode,
    IconApi,
    IconSparkles,
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/aryadwiputra/point-of-sales";
const VISIBLE_ITEMS = 5;

const MODULE_VISUALS = {
    pos: { icon: IconShoppingCart, screenshot: "/screenshots/02-pos-checkout.png" },
    inventory: {
        icon: IconBuildingWarehouse,
        screenshot: "/screenshots/07-warehouses.png",
    },
    purchasing: {
        icon: IconTruckDelivery,
        screenshot: "/screenshots/09-purchase-orders.png",
    },
    finance: { icon: IconReportMoney, screenshot: "/screenshots/12-receivables.png" },
    crm: { icon: IconUsers, screenshot: "/screenshots/19-members.png" },
    reports: { icon: IconChartBar, screenshot: "/screenshots/15-sales-report.png" },
    admin: { icon: IconShieldLock, screenshot: "/screenshots/31-audit-logs.png" },
    payments: {
        icon: IconCreditCard,
        screenshot: "/screenshots/24-payment-settings.png",
    },
    dinein: { icon: IconQrcode, screenshot: "/screenshots/01-dashboard.png" },
    api: { icon: IconApi, screenshot: "/screenshots/01-dashboard.png" },
};

export default function Features() {
    const { t } = useTranslation("landing");
    const modules = t("pages.features.modules", { returnObjects: true });

    return (
        <PublicLayout active="/fitur">
            <PublicSeo
                titleKey="pages.features.seoTitle"
                descriptionKey="pages.features.seoDesc"
                path="/fitur"
            />

            {/* Header */}
            <section className="pt-20 pb-14 px-6 bg-gradient-to-b from-primary-50 dark:from-primary-950/40 to-transparent">
                <div className="max-w-4xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 text-sm font-medium mb-5 border border-primary-100 dark:border-primary-900">
                        <IconSparkles size={16} />
                        {t("pages.features.badge")}
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        {t("pages.features.title")}
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                        {t("pages.features.desc")}
                    </p>
                    <div className="mt-8 flex flex-wrap justify-center gap-2">
                        {modules.map((m) => (
                            <a
                                key={m.key}
                                href={`#${m.key}`}
                                className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-slate-600 dark:text-slate-300 hover:border-primary-300 dark:hover:border-primary-700 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                            >
                                {m.title}
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            {/* Modules */}
            <section className="pb-20 px-6">
                <div className="max-w-5xl mx-auto grid gap-6 sm:grid-cols-2">
                    {modules.map((mod) => {
                        const visual = MODULE_VISUALS[mod.key];
                        const Icon = visual.icon;
                        const hidden = mod.items.length - VISIBLE_ITEMS;

                        return (
                            <article
                                key={mod.key}
                                id={mod.key}
                                className="scroll-mt-28 flex flex-col overflow-hidden rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-800 transition-colors"
                            >
                                <div className="aspect-[16/10] overflow-hidden border-b border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900">
                                    <img
                                        src={visual.screenshot}
                                        alt={`Screenshot ${mod.title}`}
                                        className="w-full h-full object-cover object-top"
                                        loading="lazy"
                                    />
                                </div>

                                <div className="flex flex-1 flex-col p-5">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-9 h-9 shrink-0 rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400 flex items-center justify-center">
                                            <Icon size={20} />
                                        </div>
                                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                            {mod.title}
                                        </h2>
                                    </div>
                                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                                        {mod.desc}
                                    </p>
                                    <ul className="space-y-2">
                                        {mod.items.slice(0, VISIBLE_ITEMS).map((f) => (
                                            <li key={f} className="flex items-start gap-2.5">
                                                <IconCheck
                                                    size={16}
                                                    className="text-emerald-500 mt-0.5 shrink-0"
                                                />
                                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                                    {f}
                                                </span>
                                            </li>
                                        ))}
                                        {hidden > 0 && (
                                            <li className="pl-[26px] text-xs font-medium text-slate-500 dark:text-slate-400">
                                                {t("pages.features.moreItems", { count: hidden })}
                                            </li>
                                        )}
                                    </ul>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>

            {/* CTA */}
            <section className="pb-20 px-6">
                <div className="max-w-3xl mx-auto">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-8 text-center">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                            {t("pages.features.ctaTitle")}
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 mb-6">
                            {t("pages.features.ctaDesc")}
                        </p>
                        <a
                            href={`${GITHUB_URL}/issues`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-600 hover:to-primary-700 transition-all"
                        >
                            {t("pages.features.ctaButton")}
                            <IconArrowRight size={16} />
                        </a>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
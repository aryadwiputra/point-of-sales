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
} from "@tabler/icons-react";

const GITHUB_URL = "https://github.com/aryadwiputra/point-of-sales";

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
                <div className="max-w-7xl mx-auto text-center">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white">
                        {t("pages.features.title")}
                    </h1>
                    <p className="mt-5 text-lg text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
                        {t("pages.features.desc")}
                    </p>
                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        {modules.map((m) => (
                            <a
                                key={m.key}
                                href={`#${m.key}`}
                                className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:border-primary-300 dark:hover:border-primary-700 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                            >
                                {m.title}
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            {/* Modules */}
            <section className="pb-20 px-6">
                <div className="max-w-7xl mx-auto space-y-20">
                    {modules.map((mod, idx) => {
                        const visual = MODULE_VISUALS[mod.key];
                        const Icon = visual.icon;
                        return (
                            <div
                                key={mod.key}
                                id={mod.key}
                                className={`flex flex-col ${idx % 2 === 1 ? "lg:flex-row-reverse" : "lg:flex-row"} gap-10 items-center`}
                            >
                                {/* Text */}
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                                            <Icon size={22} className="text-white" />
                                        </div>
                                        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
                                            {mod.title}
                                        </h2>
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-400 mb-5">
                                        {mod.desc}
                                    </p>
                                    <ul className="space-y-2.5">
                                        {mod.items.map((f) => (
                                            <li key={f} className="flex items-start gap-2.5">
                                                <IconCheck
                                                    size={18}
                                                    className="text-emerald-500 mt-0.5 shrink-0"
                                                />
                                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                                    {f}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Screenshot */}
                                <div className="flex-1 w-full">
                                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl bg-white dark:bg-slate-900">
                                        <img
                                            src={visual.screenshot}
                                            alt={`Screenshot ${mod.title}`}
                                            className="w-full"
                                            loading="lazy"
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* CTA */}
            <section className="pb-20 px-6">
                <div className="max-w-3xl mx-auto text-center">
                    <div className="bg-slate-900 dark:bg-slate-800 rounded-3xl p-10">
                        <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
                            {t("pages.features.ctaTitle")}
                        </h2>
                        <p className="text-slate-400 mb-6">{t("pages.features.ctaDesc")}</p>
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
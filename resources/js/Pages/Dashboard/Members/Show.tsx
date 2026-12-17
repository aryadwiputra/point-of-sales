import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link } from "@inertiajs/react";
import PageHeader from "@/Components/UI/PageHeader";
import {
    IconArrowLeft,
    IconCoins,
    IconCrown,
    IconCheck,
    IconDatabaseOff,
    IconGift,
    IconLink,
    IconPencil,
    IconReceipt,
    IconTags,
} from "@tabler/icons-react";
import { formatCurrency, formatDate, formatDateTime } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function Show({
    member,
    portalUrl,
    stats,
    recentTransactions = [],
    frequentProducts = [],
    rewardHistory = [],
    vouchers = [],
    segments = [],
}) {
    const { t } = useTranslation();
    const [portalCopied, setPortalCopied] = useState(false);
    const hasRecentTransactions = recentTransactions.length > 0;
    const hasRewardHistory = rewardHistory.length > 0;
    const hasFrequentProducts = frequentProducts.length > 0;
    const hasVouchers = vouchers.length > 0;
    const hasSegments = segments.length > 0;

    return (
        <>
            <Head title={t("members.detailTitle", { name: member.name })} />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route("members.index")}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                    >
                        <IconArrowLeft size={16} />{t("members.back")}</Link>

                    <PageHeader
                        title={member.name}
                        description={
                            <>
                                {member.no_telp || "-"}{" "}
                                {member.address ? `• ${member.address}` : ""}
                            </>
                        }
                        actions={
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-300">
                                    <IconCoins size={14} />
                                    {member.loyalty_points || 0} poin
                                </span>
                                <Link
                                    href={route("members.edit", member.id)}
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-primary-200 hover:text-primary-600 dark:border-slate-700 dark:text-slate-200 dark:hover:border-primary-800 dark:hover:text-primary-300"
                                >
                                    <IconPencil size={16} />{t("members.edit")}</Link>
                            </div>
                        }
                    >
                        <div className="mt-2 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                <IconCrown size={14} />
                                {member.loyalty_tier || "regular"}
                            </span>
                            <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                    member.is_loyalty_member
                                        ? "bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400"
                                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                            >
                                {member.is_loyalty_member
                                    ? t("common.labels.active")
                                    : t("common.labels.inactive")}
                            </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Nomor Anggota: {member.member_code || "-"}
                        </p>
                        {portalUrl && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        navigator.clipboard?.writeText(portalUrl);
                                        setPortalCopied(true);
                                        setTimeout(() => setPortalCopied(false), 2000);
                                    }}
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-primary-200 hover:text-primary-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-800 dark:hover:text-primary-300"
                                >
                                    {portalCopied ? <IconCheck size={14} /> : <IconLink size={14} />}
                                    {portalCopied ? t("customers.portalLinkCopied") : t("customers.copyPortalLink")}
                                </button>
                                <a
                                    href={portalUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs font-semibold text-primary-600 hover:underline dark:text-primary-400"
                                >
                                    {t("customers.portalTitle")}
                                </a>
                            </div>
                        )}
                    </PageHeader>
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                    <div className="space-y-6">
                        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("members.summary")}</h2>
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                    <p className="text-xs uppercase tracking-wide text-slate-500">{t("common.labels.totalTransactions")}</p>
                                    <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                        {stats?.total_transactions || 0}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                    <p className="text-xs uppercase tracking-wide text-slate-500">{t("common.labels.totalSpending")}</p>
                                    <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                                        {formatCurrency(stats?.total_spent || 0)}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                    <p className="text-xs uppercase tracking-wide text-slate-500">{t("customers.memberSince")}</p>
                                    <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                                        {member.loyalty_member_since
                                            ? formatDate(member.loyalty_member_since)
                                            : "-"}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                    <p className="text-xs uppercase tracking-wide text-slate-500">{t("customers.lastVisit")}</p>
                                    <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                                        {stats?.last_visit
                                            ? formatDate(stats.last_visit)
                                            : "-"}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center gap-2">
                                <IconReceipt size={18} className="text-primary-500" />
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("members.transactions")}</h2>
                            </div>
                            {hasRecentTransactions ? (
                                <div className="space-y-3">
                                    {recentTransactions.map((transaction) => (
                                        <div
                                            key={transaction.id}
                                            className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/50"
                                        >
                                            <div>
                                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                    {transaction.invoice}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {formatDateTime(transaction.date, {
                                                        dateStyle: "medium",
                                                        timeStyle: "short",
                                                    })}
                                                </p>
                                            </div>
                                            <p className="text-sm font-bold text-primary-600 dark:text-primary-300">
                                                {formatCurrency(transaction.total)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-xl bg-slate-50 px-4 py-8 text-center dark:bg-slate-800/50">
                                    <IconDatabaseOff size={28} className="mx-auto mb-3 text-slate-400" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("members.noTransactions")}</p>
                                </div>
                            )}
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center gap-2">
                                <IconGift size={18} className="text-primary-500" />
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.rewardHistory")}</h2>
                            </div>
                            {hasRewardHistory ? (
                                <div className="space-y-3">
                                    {rewardHistory.map((history) => (
                                        <div
                                            key={history.id}
                                            className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/50"
                                        >
                                            <div className="flex items-center justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {history.reference || history.type}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {history.notes}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p
                                                        className={`text-sm font-bold ${
                                                            history.points_delta >= 0
                                                                ? "text-success-600 dark:text-success-300"
                                                                : "text-danger-600 dark:text-danger-300"
                                                        }`}
                                                    >
                                                        {history.points_delta >= 0
                                                            ? "+"
                                                            : ""}
                                                        {history.points_delta} poin
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {formatDateTime(history.created_at, {
                                                            dateStyle: "medium",
                                                            timeStyle: "short",
                                                        })}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-xl bg-slate-50 px-4 py-8 text-center dark:bg-slate-800/50">
                                    <IconDatabaseOff size={28} className="mx-auto mb-3 text-slate-400" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.labels.noRewardHistory")}</p>
                                </div>
                            )}
                        </section>
                    </div>

                    <div className="space-y-6">
                        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("members.info")}</h2>
                            <div className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                    <p className="text-xs uppercase tracking-wide text-slate-500">{t("members.loyaltyTier")}</p>
                                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                                        {member.loyalty_tier || "regular"}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                    <p className="text-xs uppercase tracking-wide text-slate-500">{t("common.labels.pointsBalance")}</p>
                                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                                        {member.loyalty_points || 0} poin
                                    </p>
                                </div>
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                    <p className="text-xs uppercase tracking-wide text-slate-500">{t("common.labels.totalTransactionValue")}</p>
                                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                                        {formatCurrency(stats?.total_spent || 0)}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center gap-2">
                                <IconTags size={18} className="text-primary-500" />
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("members.relatedSegments")}</h2>
                            </div>
                            {hasSegments ? (
                                <div className="flex flex-wrap gap-2">
                                    {segments.map((segment) => (
                                        <span
                                            key={segment.id}
                                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                                                segment.source === "manual"
                                                    ? "bg-primary-100 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300"
                                                    : "bg-success-100 text-success-700 dark:bg-success-950/40 dark:text-success-300"
                                            }`}
                                        >
                                            {segment.name}
                                            <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] uppercase tracking-wide dark:bg-slate-900/40">
                                                {segment.source}
                                            </span>
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-xl bg-slate-50 px-4 py-8 text-center dark:bg-slate-800/50">
                                    <IconDatabaseOff size={28} className="mx-auto mb-3 text-slate-400" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("members.noSegments")}</p>
                                </div>
                            )}
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.favoriteProducts")}</h2>
                            {hasFrequentProducts ? (
                                <div className="flex flex-wrap gap-2">
                                    {frequentProducts.map((product) => (
                                        <span
                                            key={product.id}
                                            className="inline-flex rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-300"
                                        >
                                            {product.title} x{product.total_qty}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-xl bg-slate-50 px-4 py-8 text-center dark:bg-slate-800/50">
                                    <IconDatabaseOff size={28} className="mx-auto mb-3 text-slate-400" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.labels.noFavoriteProducts")}</p>
                                </div>
                            )}
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("members.vouchers")}</h2>
                            {hasVouchers ? (
                                <div className="space-y-3">
                                    {vouchers.map((voucher) => (
                                        <div
                                            key={voucher.id}
                                            className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {voucher.code}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {voucher.name}
                                                    </p>
                                                </div>
                                                <span className="text-xs font-medium text-primary-600 dark:text-primary-300">
                                                    {voucher.discount_type === "percentage"
                                                        ? `${voucher.discount_value}%`
                                                        : formatCurrency(voucher.discount_value)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-xl bg-slate-50 px-4 py-8 text-center dark:bg-slate-800/50">
                                    <IconDatabaseOff size={28} className="mx-auto mb-3 text-slate-400" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("members.noVouchers")}</p>
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;

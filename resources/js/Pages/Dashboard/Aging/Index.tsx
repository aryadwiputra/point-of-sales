import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, usePage } from "@inertiajs/react";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import { agingBucketStatus, statusMeta } from "@/Utils/status";
import { formatCurrency } from "@/Utils/format";
import {
    IconAlertTriangle,
    IconClock,
    IconReceipt,
    IconTruck,
} from "@tabler/icons-react";

export default function AgingIndex() {
    const { payableAgingSummary, receivableAgingSummary, payableNotifications, receivableNotifications } = usePage().props;

    const payableTotalOutstanding = payableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;
    const receivableTotalOutstanding = receivableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;

    const payablesDueSoon = payableNotifications?.length || 0;
    const receivablesDueSoon = receivableNotifications?.length || 0;

    return (
        <>
            <Head title="Aging & Pengingat" />
            <div className="space-y-6">
                <PageHeader
                    title="Aging & Pengingat"
                    description="Ringkasan piutang dan hutang berdasarkan aging bucket, plus pengingat jatuh tempo."
                />

                {/* Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="p-2 rounded-lg bg-danger-50 dark:bg-danger-950/30">
                                <IconTruck size={20} className="text-danger-500" />
                            </div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Hutang</p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                            {formatCurrency(payableTotalOutstanding)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{payablesDueSoon} akan jatuh tempo</p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-950/30">
                                <IconReceipt size={20} className="text-primary-500" />
                            </div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Piutang</p>
                        </div>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                            {formatCurrency(receivableTotalOutstanding)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{receivablesDueSoon} akan jatuh tempo</p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="p-2 rounded-lg bg-warning-50 dark:bg-warning-950/30">
                                <IconAlertTriangle size={20} className="text-warning-500" />
                            </div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Hutang Overdue</p>
                        </div>
                        <p className="text-2xl font-bold text-warning-600">
                            {formatCurrency(
                                (payableAgingSummary?.find((b) => b.bucket === "90+")?.remaining || 0) +
                                (payableAgingSummary?.find((b) => b.bucket === "61-90")?.remaining || 0)
                            )}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">61+ hari</p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="p-2 rounded-lg bg-danger-50 dark:bg-danger-950/30">
                                <IconReceipt size={20} className="text-danger-500" />
                            </div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Piutang Overdue</p>
                        </div>
                        <p className="text-2xl font-bold text-danger-600">
                            {formatCurrency(
                                (receivableAgingSummary?.find((b) => b.bucket === "90+")?.remaining || 0) +
                                (receivableAgingSummary?.find((b) => b.bucket === "61-90")?.remaining || 0)
                            )}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">61+ hari</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Payable Aging */}
                    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                <IconTruck size={20} className="text-danger-500" />
                                Aging Hutang Supplier
                            </h2>
                        </div>
                        <div className="p-5">
                            <div className="space-y-3 mb-6">
                                {payableAgingSummary?.map((bucket) => (
                                    <div key={bucket.bucket} className="flex items-center justify-between">
                                        <Badge tone={statusMeta(agingBucketStatus, bucket.bucket).tone}>
                                            {statusMeta(agingBucketStatus, bucket.bucket).label}
                                        </Badge>
                                        <div className="text-right">
                                            <p className="text-sm font-bold text-slate-800 dark:text-white">
                                                {formatCurrency(bucket.remaining)}
                                            </p>
                                            <p className="text-xs text-slate-500">{bucket.count} nota</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {payableNotifications?.length > 0 && (
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-1.5">
                                        <IconClock size={16} className="text-warning-500" />
                                        Akan Jatuh Tempo
                                    </h3>
                                    <div className="space-y-2">
                                        {payableNotifications.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={route("payables.show", item.id)}
                                                className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                            >
                                                <div>
                                                    <p className="text-sm font-medium text-slate-800 dark:text-white">{item.title}</p>
                                                    <p className="text-xs text-slate-500">{item.time}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-semibold text-warning-600">{item.subtitle}</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Receivable Aging */}
                    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                <IconReceipt size={20} className="text-primary-500" />
                                Aging Piutang Pelanggan
                            </h2>
                        </div>
                        <div className="p-5">
                            <div className="space-y-3 mb-6">
                                {receivableAgingSummary?.map((bucket) => (
                                    <div key={bucket.bucket} className="flex items-center justify-between">
                                        <Badge tone={statusMeta(agingBucketStatus, bucket.bucket).tone}>
                                            {statusMeta(agingBucketStatus, bucket.bucket).label}
                                        </Badge>
                                        <div className="text-right">
                                            <p className="text-sm font-bold text-slate-800 dark:text-white">
                                                {formatCurrency(bucket.remaining)}
                                            </p>
                                            <p className="text-xs text-slate-500">{bucket.count} nota</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {receivableNotifications?.length > 0 && (
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-1.5">
                                        <IconClock size={16} className="text-warning-500" />
                                        Akan Jatuh Tempo
                                    </h3>
                                    <div className="space-y-2">
                                        {receivableNotifications.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={route("receivables.show", item.id)}
                                                className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                            >
                                                <div>
                                                    <p className="text-sm font-medium text-slate-800 dark:text-white">{item.title}</p>
                                                    <p className="text-xs text-slate-500">{item.time}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-semibold text-warning-600">{item.subtitle}</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

AgingIndex.layout = (page) => <DashboardLayout children={page} />;

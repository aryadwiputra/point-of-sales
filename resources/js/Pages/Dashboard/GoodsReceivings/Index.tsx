
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { buttonStyles } from "@/Components/UI/Button";
import SearchInput from "@/Components/UI/SearchInput";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import { useAuthorization } from "@/Utils/authorization";
import { formatDateTime } from "@/Utils/format";
import {
    IconCirclePlus,
    IconEye,
    IconTruckDelivery,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Index({ receivings, filters }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();

    const handleFilterChange = (key, value) => {
        router.get(
            route("goods-receivings.index"),
            { ...filters, [key]: value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <>
            <Head title={t("goodsReceivings.title")} />
            <PageHeader
                className="mb-6"
                title={t("goodsReceivings.title")}
                description={t("goodsReceivings.subtitle")}
                actions={
                    can("goods-receivings-create") && (
                        <Link
                            href={route("goods-receivings.create")}
                            className={buttonStyles()}
                        >
                            <IconCirclePlus size={18} />{t("purchaseOrders.receiveGoods")}</Link>
                    )
                }
            />

            <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <SearchInput
                    value={filters.search || ""}
                    onChange={(e) => handleFilterChange("search", e.target.value)}
                    label={t("supplierReturns.searchDocument")}
                    placeholder={t("supplierReturns.searchDocumentPlaceholder")}
                    inputClassName="h-11"
                />
            </div>

            <Table.Card title={t("goodsReceivings.listTitle")} className="hidden sm:block">
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t("supplierReturns.document")}</Table.Th>
                            <Table.Th>{t("goodsReceivings.poReference")}</Table.Th>
                            <Table.Th>{t("suppliers.singular")}</Table.Th>
                            <Table.Th>{t("goodsReceivings.receivedDate")}</Table.Th>
                            <Table.Th>{t("goodsReceivings.receivedBy")}</Table.Th>
                            <Table.Th className="w-24 text-center">{t("common.labels.action")}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {receivings.data.length > 0 ? (
                            receivings.data.map((gr) => (
                                <Table.Tr key={gr.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <Table.Td>
                                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                                            {gr.document_number}
                                        </p>
                                    </Table.Td>
                                    <Table.Td>
                                        <Link
                                            href={route("purchase-orders.show", gr.purchase_order_id)}
                                            className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                        >
                                            {gr.purchase_order?.document_number || "-"}
                                        </Link>
                                    </Table.Td>
                                    <Table.Td>{gr.supplier?.name || "-"}</Table.Td>
                                    <Table.Td>{formatDateTime(gr.received_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                    <Table.Td>{gr.receiver?.name || "-"}</Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route("goods-receivings.show", gr.id)}
                                            aria-label={t("common.a11y.viewName", { name: gr.document_number })}
                                            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:text-primary-400"
                                        >
                                            <IconEye size={18} />
                                        </Link>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                            <Table.Empty colSpan={6} message={
                                <div className="text-slate-500 dark:text-slate-400">{t("goodsReceivings.empty")}</div>
                            }>
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconTruckDelivery size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            <div className="flex flex-col gap-3 sm:hidden">
                {receivings.data.length ? (
                    receivings.data.map((gr) => (
                        <Link
                            key={gr.id}
                            href={route("goods-receivings.show", gr.id)}
                            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {t("supplierReturns.document")}
                                    </p>
                                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                                        {gr.document_number}
                                    </p>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {formatDateTime(gr.received_at, {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    })}
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {t("suppliers.singular")}
                                    </p>
                                    <p className="font-medium">
                                        {gr.supplier?.name || "-"}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {t("goodsReceivings.receivedBy")}
                                    </p>
                                    <p className="font-medium">
                                        {gr.receiver?.name || "-"}
                                    </p>
                                </div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t("goodsReceivings.poReference")}:{" "}
                                {gr.purchase_order?.document_number || "-"}
                            </p>
                        </Link>
                    ))
                ) : (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                        {t("goodsReceivings.empty")}
                    </div>
                )}
            </div>

            {receivings.last_page > 1 && <Pagination links={receivings.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;

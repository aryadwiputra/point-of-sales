
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link } from "@inertiajs/react";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import {
    IconArrowLeft,
    IconPackage,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Show({ receiving }) {
    const { t } = useTranslation();
    return (
        <>
            <Head title={receiving.document_number} />
            <div className="mb-6">
                <Link
                    href={route("goods-receivings.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />{t("goodsReceivings.backToList")}</Link>
                <PageHeader
                    title={receiving.document_number}
                    description={
                        <>
                            PO Referensi: {" "}
                            <Link
                                href={route("purchase-orders.show", receiving.purchase_order_id)}
                                className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                            >
                                {receiving.purchase_order?.document_number || "-"}
                            </Link>
                            {" "}&bull; {t("common.labels.supplierColon")} {receiving.supplier?.name || "-"}
                            {" "}&bull; {t("common.labels.receivedByColon")} {receiving.receiver?.name || "-"}
                            {" "}&bull; {formatDateTime(receiving.received_at, { dateStyle: "medium", timeStyle: "short" })}
                        </>
                    }
                />
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <Table.Card title={t("goodsReceivings.itemsReceived")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("products.title")}</Table.Th>
                                <Table.Th>{t("goodsReceivings.qtyReceived")}</Table.Th>
                                <Table.Th>{t("purchaseOrders.unitPrice")}</Table.Th>
                                <Table.Th>{t("common.labels.subtotal")}</Table.Th>
                                <Table.Th>{t("common.labels.note")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {receiving.items.length > 0 ? (
                                receiving.items.map((item) => {
                                    const unitPrice = item.purchase_order_item?.unit_price || 0;
                                    return (
                                        <Table.Tr key={item.id}>
                                            <Table.Td>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">
                                                    {item.product?.title || t("common.labels.productHash", { id: item.product_id })}
                                                </p>
                                                <p className="text-xs text-slate-500">{item.product?.sku || "-"}</p>
                                            </Table.Td>
                                            <Table.Td className="font-semibold">{item.qty_received}</Table.Td>
                                            <Table.Td>{formatCurrency(unitPrice)}</Table.Td>
                                            <Table.Td className="font-semibold">{formatCurrency(item.qty_received * unitPrice)}</Table.Td>
                                            <Table.Td className="text-xs text-slate-500">{item.notes || "-"}</Table.Td>
                                        </Table.Tr>
                                    );
                                })
                            ) : (
                                <Table.Empty colSpan={5} message={
                                    <div className="text-slate-500 dark:text-slate-400">{t("goodsReceivings.noItems")}</div>
                                }>
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconPackage size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <div className="space-y-6">
                    {receiving.notes && (
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.note")}</h2>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{receiving.notes}</p>
                        </div>
                    )}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.information")}</h2>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500">{t("supplierReturns.document")}</span>
                                <span className="font-medium text-slate-800 dark:text-slate-200">{receiving.document_number}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">{t("goodsReceivings.poReference")}</span>
                                <Link
                                    href={route("purchase-orders.show", receiving.purchase_order_id)}
                                    className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                >
                                    {receiving.purchase_order?.document_number || "-"}
                                </Link>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">{t("goodsReceivings.receivedDate")}</span>
                                <span className="font-medium text-slate-800 dark:text-slate-200">{formatDateTime(receiving.received_at, { dateStyle: "medium", timeStyle: "short" })}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">{t("goodsReceivings.receivedBy")}</span>
                                <span className="font-medium text-slate-800 dark:text-slate-200">{receiving.receiver?.name || "-"}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;

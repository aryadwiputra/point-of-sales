import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, useForm } from "@inertiajs/react";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import {
    IconArrowLeft,
    IconTruckDelivery,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Create({ orders }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        purchase_order_id: "",
        notes: "",
        items: [],
    });

    const [selectedPoId, setSelectedPoId] = useState("");
    const selectedOrder = orders.find((o) => o.id === Number(selectedPoId));

    const selectPO = (poId) => {
        setSelectedPoId(poId);
        const order = orders.find((o) => o.id === Number(poId));
        if (order) {
            const initialItems = order.items
                .filter((item) => {
                    const outstanding = item.qty_ordered - (item.qty_received || 0);
                    return outstanding > 0;
                })
                .map((item) => ({
                    purchase_order_item_id: item.id,
                    product_title: item.product?.title || t("common.labels.productHash", { id: item.product_id }),
                    product_sku: item.product?.sku || "-",
                    qty_ordered: item.qty_ordered,
                    qty_received_already: item.qty_received || 0,
                    outstanding: item.qty_ordered - (item.qty_received || 0),
                    qty_received: item.qty_ordered - (item.qty_received || 0),
                    notes: "",
                }));
            setData({
                purchase_order_id: poId,
                notes: "",
                items: initialItems,
            });
        }
    };

    const updateItem = (index, value) => {
        const items = [...data.items];
        const maxQty = items[index].outstanding;
        items[index] = { ...items[index], qty_received: Math.min(parseInt(value) || 0, maxQty) };
        setData("items", items);
    };

    const submit = (e) => {
        e.preventDefault();
        if (!data.purchase_order_id) {
            toast.error(t("goodsReceivings.selectPOFirst"));
            return;
        }
        const validItems = data.items.filter((item) => item.qty_received > 0);
        if (validItems.length === 0) {
            toast.error(t("goodsReceivings.receiveAtLeastOne"));
            return;
        }
        setData("items", validItems);
        post(route("goods-receivings.store"), {
            onSuccess: () => toast.success(t("goodsReceivings.createSuccess")),
            onError: () => toast.error(t("goodsReceivings.createFailed")),
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title={t("purchaseOrders.receiveGoods")} />
            <div className="mb-6">
                <Link
                    href={route("goods-receivings.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />{t("goodsReceivings.backToList")}</Link>
                <PageHeader title={t("purchaseOrders.receiveGoods")} />
            </div>

            <form onSubmit={submit} className="max-w-4xl">
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("goodsReceivings.selectPO")}</h2>
                        <Field label={t("goodsReceivings.purchaseOrder")} error={errors.purchase_order_id}>
                            <Select
                                value={selectedPoId}
                                onChange={(e) => selectPO(e.target.value)}
                                className="h-11"
                            >
                                <option value="">{t("goodsReceivings.selectPOHint")}</option>
                                {orders.map((order) => (
                                    <option key={order.id} value={order.id}>
                                        {order.document_number} - {order.supplier?.name || t("common.labels.withoutSupplier")}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </div>

                    {selectedOrder && data.items.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("goodsReceivings.itemsReceived")}</h2>
                            <Table className="mt-4">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t("products.title")}</Table.Th>
                                        <Table.Th align="right">{t("goodsReceivings.qtyPO")}</Table.Th>
                                        <Table.Th align="right">{t("goodsReceivings.alreadyReceived")}</Table.Th>
                                        <Table.Th align="right">{t("common.labels.remaining")}</Table.Th>
                                        <Table.Th align="right">{t("goodsReceivings.qtyReceived")}</Table.Th>
                                        <Table.Th align="right">{t("common.labels.note")}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {data.items.map((item, index) => (
                                        <Table.Tr key={item.purchase_order_item_id}>
                                            <Table.Td>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{item.product_title}</p>
                                                <p className="text-xs text-slate-500">{item.product_sku}</p>
                                            </Table.Td>
                                            <Table.Td align="right">{item.qty_ordered}</Table.Td>
                                            <Table.Td align="right" className="text-slate-500">{item.qty_received_already}</Table.Td>
                                            <Table.Td align="right" className="font-semibold text-warning-600">{item.outstanding}</Table.Td>
                                            <Table.Td align="right">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    max={item.outstanding}
                                                    aria-label={`Qty diterima ${item.product_title}`}
                                                    value={item.qty_received}
                                                    onChange={(e) => updateItem(index, e.target.value)}
                                                    className="h-10 w-24 text-right"
                                                />
                                            </Table.Td>
                                            <Table.Td align="right">
                                                <Input
                                                    type="text"
                                                    value={item.notes || ""}
                                                    onChange={(e) => {
                                                        const items = [...data.items];
                                                        items[index] = { ...items[index], notes: e.target.value };
                                                        setData("items", items);
                                                    }}
                                                    aria-label={t("common.a11y.notesFor", { name: item.product_title })}
                                                    placeholder="-"
                                                    className="h-10 w-32"
                                                />
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </div>
                    )}

                    {selectedOrder && data.items.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("goodsReceivings.receivingNotes")}</h2>
                            <Field label={t("goodsReceivings.receivingNotes")}>
                                <Textarea
                                    value={data.notes}
                                    onChange={(e) => setData("notes", e.target.value)}
                                    rows={3}
                                    placeholder={t("goodsReceivings.receivingNotesPlaceholder")}
                                />
                            </Field>
                        </div>
                    )}

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route("goods-receivings.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >{t("common.buttons.cancel")}</Link>
                        {selectedOrder && data.items.length > 0 && (
                            <Button
                                type="submit"
                                loading={processing}
                                disabled={processing}
                            >
                                <IconTruckDelivery size={18} />
                                {processing ? t("common.labels.saving") : t("goodsReceivings.confirmReceiving")}
                            </Button>
                        )}
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;

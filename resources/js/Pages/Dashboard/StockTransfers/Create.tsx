import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, useForm } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import { IconArrowLeft, IconPlus, IconTrash, IconPackage } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Create({ warehouses, products }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        source_warehouse_id: "",
        destination_warehouse_id: "",
        document_number: "",
        notes: "",
        items: [],
    });

    const [searchProduct, setSearchProduct] = useState("");
    const filteredProducts = products.filter(
        (p) => p.title.toLowerCase().includes(searchProduct.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(searchProduct.toLowerCase()))
    );

    const addItem = (product) => {
        if (data.items.some((i) => i.product_id === product.id)) {
            toast.error(t("stockTransfers.duplicateProduct"));
            return;
        }
        setData("items", [...data.items, { product_id: product.id, product_title: product.title, product_sku: product.sku || "-", qty: 1 }]);
    };

    const removeItem = (index) => setData("items", data.items.filter((_, i) => i !== index));
    const updateItem = (index, value) => {
        const items = [...data.items];
        items[index] = { ...items[index], qty: Math.max(1, parseInt(value) || 1) };
        setData("items", items);
    };

    const submit = (e) => {
        e.preventDefault();
        if (data.items.length === 0) {
            toast.error(t("stockTransfers.emptyItemsError"));
            return;
        }
        if (data.source_warehouse_id === data.destination_warehouse_id) {
            toast.error(t("stockTransfers.sameWarehouseError"));
            return;
        }
        post(route("stock-transfers.store"), {
            onError: () => toast.error(t("stockTransfers.createFailed")),
        });
    };

    const warehousesExcept = (excludeId) => warehouses.filter((w) => String(w.id) !== String(excludeId));

    return (
        <>
            <Head title={t("stockTransfers.createTitle")} />
            <div className="mb-6">
                <Link href={route("stock-transfers.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600">
                    <IconArrowLeft size={16} />{t("stockTransfers.backToList")}</Link>
                <PageHeader title={t("stockTransfers.createTitle")} />
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("stockTransfers.infoTitle")}</h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <Field label={t("stockTransfers.sourceWarehouse")} error={errors.source_warehouse_id}>
                                <Select
                                    value={data.source_warehouse_id}
                                    onChange={(e) => setData({ ...data, source_warehouse_id: e.target.value })}
                                    className="h-11"
                                >
                                    <option value="">{t("purchaseOrders.selectWarehouse")}</option>
                                    {warehouses.map((w) => (<option key={w.id} value={w.id}>{w.code} — {w.name}</option>))}
                                </Select>
                            </Field>
                            <Field label={t("stockTransfers.targetWarehouse")} error={errors.destination_warehouse_id}>
                                <Select
                                    value={data.destination_warehouse_id}
                                    onChange={(e) => setData({ ...data, destination_warehouse_id: e.target.value })}
                                    className="h-11"
                                >
                                    <option value="">{t("purchaseOrders.selectWarehouse")}</option>
                                    {warehousesExcept(data.source_warehouse_id).map((w) => (<option key={w.id} value={w.id}>{w.code} — {w.name}</option>))}
                                </Select>
                            </Field>
                            <Field label={t("stockTransfers.documentNumber")}>
                                <Input
                                    type="text"
                                    value={data.document_number}
                                    onChange={(e) => setData("document_number", e.target.value)}
                                    placeholder={t("stockTransfers.autoGenerateHint")}
                                    className="h-11"
                                />
                            </Field>
                            <Field label={t("common.labels.note")}>
                                <Input
                                    type="text"
                                    value={data.notes}
                                    onChange={(e) => setData("notes", e.target.value)}
                                    placeholder={t("common.labels.optional")}
                                    className="h-11"
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("stockTransfers.itemsTitle")}</h2>
                        <div className="mb-4">
                            <Field label={t("stockOpnames.searchProductTitle")}>
                                <SearchInput
                                    value={searchProduct}
                                    onChange={(e) => setSearchProduct(e.target.value)}
                                    placeholder={t("stockTransfers.searchProductPlaceholder")}
                                    inputClassName="h-11"
                                />
                            </Field>
                        </div>
                        {searchProduct && filteredProducts.length > 0 && (
                            <div className="mb-4 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                                {filteredProducts.map((product) => (
                                    <Button key={product.id} type="button" variant="ghost" fullWidth onClick={() => addItem(product)} className="!h-auto justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-left hover:border-primary-200 hover:bg-primary-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-700 dark:hover:bg-primary-950/20">
                                        <div>
                                            <p className="font-medium text-slate-800 dark:text-slate-200">{product.title}</p>
                                            <p className="text-xs text-slate-500">{product.sku || "-"} &bull; Stok: {product.stock}</p>
                                        </div>
                                    </Button>
                                ))}
                            </div>
                        )}
                        {data.items.length > 0 ? (
                            <Table className="mt-4">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t("products.title")}</Table.Th>
                                        <Table.Th align="right">{t("common.labels.quantity")}</Table.Th>
                                        <Table.Th className="w-16" />
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {data.items.map((item, index) => (
                                        <Table.Tr key={index}>
                                            <Table.Td>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{item.product_title}</p>
                                                <p className="text-xs text-slate-500">{item.product_sku}</p>
                                            </Table.Td>
                                            <Table.Td align="right">
                                                <Input
                                                    type="number"
                                                    min="1"
                                                    aria-label={`Qty ${item.product_title}`}
                                                    value={item.qty}
                                                    onChange={(e) => updateItem(index, e.target.value)}
                                                    className="h-10 w-20 text-right"
                                                />
                                            </Table.Td>
                                            <Table.Td align="center">
                                                <IconButton
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    label={t("common.a11y.deleteName", { name: item.product_title })}
                                                    onClick={() => removeItem(index)}
                                                    className="text-slate-400 hover:text-danger-600"
                                                >
                                                    <IconTrash size={16} />
                                                </IconButton>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                                <IconPackage size={40} className="mx-auto text-slate-300 dark:text-slate-600" />
                                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("stockTransfers.emptyItemsHint")}</p>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3">
                        <Link href={route("stock-transfers.index")} className={buttonStyles({ variant: "secondary" })}>{t("common.buttons.cancel")}</Link>
                        <Button type="submit" loading={processing} disabled={processing}>
                            <IconPlus size={18} />
                            {processing ? t("common.labels.saving") : t("stockTransfers.saveDraft")}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;

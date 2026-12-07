import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import { formatCurrency } from "@/Utils/format";
import { IconArrowLeft, IconPlus, IconTrash } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Create({ suppliers, goodsReceivings, products }) {
    const { t } = useTranslation();
    const { errors } = usePage().props;
    const { data, setData, post, processing } = useForm({
        supplier_id: "",
        goods_receiving_id: "",
        payable_id: "",
        notes: "",
        items: [],
    });

    const [selectedGrId, setSelectedGrId] = useState("");
    const [searchProduct, setSearchProduct] = useState("");

    const selectedGr = goodsReceivings.find((gr) => gr.id === Number(selectedGrId));

    const filteredProducts = products.filter(
        (p) =>
            p.title.toLowerCase().includes(searchProduct.toLowerCase()) ||
            (p.sku && p.sku.toLowerCase().includes(searchProduct.toLowerCase()))
    );

    const addItemFromProduct = (product) => {
        if (data.items.some((i) => i.product_id === product.id)) {
            toast.error(t("supplierReturns.duplicateProduct"));
            return;
        }
        setData("items", [
            ...data.items,
            {
                product_id: product.id,
                product_title: product.title,
                product_sku: product.sku || "-",
                qty_returned: 1,
                unit_price: Number(product.buy_price) || 0,
                reason: "",
                notes: "",
            },
        ]);
    };

    const addItemFromGr = (grItem) => {
        if (data.items.some((i) => i.goods_receiving_item_id === grItem.id)) {
            toast.error(t("supplierReturns.duplicateItem"));
            return;
        }
        setData("items", [
            ...data.items,
            {
                goods_receiving_item_id: grItem.id,
                product_id: grItem.product_id,
                product_title: grItem.product?.title || t("common.labels.productHash", { id: grItem.product_id }),
                product_sku: grItem.product?.sku || "-",
                qty_returned: 1,
                unit_price: Number(grItem.purchase_order_item?.unit_price) || 0,
                reason: "",
                notes: "",
            },
        ]);
    };

    const removeItem = (index) => {
        setData("items", data.items.filter((_, i) => i !== index));
    };

    const updateItem = (index, key, value) => {
        const items = [...data.items];
        if (key === "qty_returned") {
            items[index] = { ...items[index], qty_returned: parseInt(value) || 0 };
        } else if (key === "unit_price") {
            items[index] = { ...items[index], unit_price: Number(value) || 0 };
        } else {
            items[index] = { ...items[index], [key]: value };
        }
        setData("items", items);
    };

    const submit = (e) => {
        e.preventDefault();
        if (data.items.length === 0) {
            toast.error(t("supplierReturns.emptyItemsError"));
            return;
        }
        if (!data.supplier_id) {
            toast.error(t("supplierReturns.selectSupplierError"));
            return;
        }
        post(route("supplier-returns.store"), {
            onError: () => toast.error(t("supplierReturns.createFailed")),
        });
    };

    const total = data.items.reduce((sum, item) => sum + item.qty_returned * item.unit_price, 0);

    return (
        <>
            <Head title={t("supplierReturns.createTitle")} />
            <div className="mb-6">
                <Link
                    href={route("supplier-returns.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />{t("supplierReturns.backToList")}</Link>
                <PageHeader title={t("supplierReturns.createTitle")} />
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("supplierReturns.infoTitle")}</h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <Field label={t("suppliers.singular")} error={errors.supplier_id}>
                                <Select
                                    value={data.supplier_id}
                                    onChange={(e) => {
                                        setData({ supplier_id: e.target.value, goods_receiving_id: "", payable_id: "", items: [] });
                                        setSelectedGrId("");
                                    }}
                                    className="h-11"
                                >
                                    <option value="">{t("supplierReturns.selectSupplier")}</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t("supplierReturns.grOptional")}>
                                <Select
                                    value={selectedGrId}
                                    onChange={(e) => {
                                        setSelectedGrId(e.target.value);
                                        setData("goods_receiving_id", e.target.value);
                                    }}
                                    disabled={!data.supplier_id}
                                    className="h-11"
                                >
                                    <option value="">{t("supplierReturns.notLinkedGR")}</option>
                                    {goodsReceivings.map((gr) => (
                                        <option key={gr.id} value={gr.id}>
                                            {gr.document_number} ({gr.items?.length || 0} item)
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t("common.labels.note")}>
                                <Input
                                    type="text"
                                    value={data.notes}
                                    onChange={(e) => setData("notes", e.target.value)}
                                    placeholder={t("supplierReturns.notes")}
                                    className="h-11"
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("supplierReturns.itemsTitle")}</h2>

                        {selectedGr && (
                            <div className="mb-4">
                                <p className="mb-2 text-sm font-medium text-slate-600 dark:text-slate-400">
                                    {t("supplierReturns.itemsFromGr", { document: selectedGr.document_number })}
                                </p>
                                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-100 p-3 dark:border-slate-700">
                                    {selectedGr.items?.map((grItem) => {
                                        const outstanding = grItem.qty_received || 0;
                                        return outstanding > 0 ? (
                                            <Button
                                                key={grItem.id}
                                                type="button"
                                                variant="ghost"
                                                fullWidth
                                                onClick={() => addItemFromGr(grItem)}
                                                className="!h-auto justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-2 text-left text-sm hover:border-primary-200 hover:bg-primary-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-700 dark:hover:bg-primary-950/20"
                                            >
                                                <div>
                                                    <p className="font-medium text-slate-800 dark:text-slate-200">
                                                        {grItem.product?.title || t("common.labels.productHash", { id: grItem.product_id })}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {grItem.product?.sku || "-"} &bull; {t("common.labels.price")}: {formatCurrency(grItem.purchase_order_item?.unit_price || 0)}
                                                    </p>
                                                </div>
                                                <span className="text-xs text-primary-600">+ {t("common.buttons.add")}</span>
                                            </Button>
                                        ) : null;
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="mb-4 flex gap-3">
                            <Field label={t("supplierReturns.searchProduct")} className="flex-1">
                                <SearchInput
                                    value={searchProduct}
                                    onChange={(e) => setSearchProduct(e.target.value)}
                                    placeholder={t("supplierReturns.searchProductPlaceholder")}
                                    className="flex-1"
                                    inputClassName="h-11"
                                />
                            </Field>
                        </div>
                        {searchProduct && filteredProducts.length > 0 && (
                            <div className="mb-4 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                                {filteredProducts.map((product) => (
                                    <Button
                                        key={product.id}
                                        type="button"
                                        variant="ghost"
                                        fullWidth
                                        onClick={() => addItemFromProduct(product)}
                                        className="!h-auto justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-left text-sm hover:border-primary-200 hover:bg-primary-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-700 dark:hover:bg-primary-950/20"
                                    >
                                        <div>
                                            <p className="font-medium text-slate-800 dark:text-slate-200">{product.title}</p>
                                            <p className="text-xs text-slate-500">{product.sku || "-"} &bull; Stok: {product.stock}</p>
                                        </div>
                                        <span className="text-xs text-slate-500">{formatCurrency(product.buy_price)}</span>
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
                                        <Table.Th align="right">{t("common.labels.price")}</Table.Th>
                                        <Table.Th align="right">{t("common.labels.subtotal")}</Table.Th>
                                        <Table.Th>{t("supplierReturns.reason")}</Table.Th>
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
                                                    aria-label={t("supplierReturns.qtyForItem", { name: item.product_title })}
                                                    value={item.qty_returned}
                                                    onChange={(e) => updateItem(index, "qty_returned", e.target.value)}
                                                    className="h-10 w-20 text-right"
                                                />
                                            </Table.Td>
                                            <Table.Td align="right">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    step="100"
                                                    aria-label={t("common.a11y.priceFor", { name: item.product_title })}
                                                    value={item.unit_price}
                                                    onChange={(e) => updateItem(index, "unit_price", e.target.value)}
                                                    className="h-10 w-28 text-right"
                                                />
                                            </Table.Td>
                                            <Table.Td align="right" className="font-semibold text-slate-800 dark:text-slate-200">
                                                {formatCurrency(item.qty_returned * item.unit_price)}
                                            </Table.Td>
                                            <Table.Td>
                                                <Input
                                                    type="text"
                                                    value={item.reason || ""}
                                                    onChange={(e) => updateItem(index, "reason", e.target.value)}
                                                    aria-label={t("supplierReturns.reasonForItem", { name: item.product_title })}
                                                    placeholder={t("supplierReturns.reasonLabel")}
                                                    className="h-10 w-full"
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
                                    <Table.Tr>
                                        <Table.Td colSpan={3} align="right" className="font-bold text-slate-800 dark:text-slate-200">{t("common.labels.total")}</Table.Td>
                                        <Table.Td align="right" className="font-bold text-danger-600">{formatCurrency(total)}</Table.Td>
                                        <Table.Td colSpan={2} />
                                    </Table.Tr>
                                </Table.Tbody>
                            </Table>
                        ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                                <p className="text-sm text-slate-500 dark:text-slate-400">{t("supplierReturns.emptyItemsHint")}</p>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route("supplier-returns.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >{t("common.buttons.cancel")}</Link>
                        <Button
                            type="submit"
                            loading={processing}
                            disabled={processing}
                        >
                            <IconPlus size={18} />
                            {processing ? t("common.labels.saving") : t("supplierReturns.saveReturn")}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;

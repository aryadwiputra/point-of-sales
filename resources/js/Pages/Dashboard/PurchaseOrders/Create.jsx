import React, { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import {
    IconArrowLeft,
    IconPackage,
    IconPlus,
    IconTrash,
    IconShoppingCart,
} from "@tabler/icons-react";
import toast from "react-hot-toast";

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    }).format(value);

export default function Create({ suppliers, products, warehouses = [] }) {
    const { data, setData, post, processing, errors } = useForm({
        supplier_id: "",
        warehouse_id: "",
        document_number: "",
        notes: "",
        items: [],
    });

    const [searchProduct, setSearchProduct] = useState("");
    const filteredProducts = products.filter(
        (p) =>
            p.title.toLowerCase().includes(searchProduct.toLowerCase()) ||
            (p.sku && p.sku.toLowerCase().includes(searchProduct.toLowerCase()))
    );

    const addItem = (product) => {
        if (data.items.some((i) => i.product_id === product.id)) {
            toast.error("Produk sudah ada di daftar.");
            return;
        }
        setData("items", [
            ...data.items,
            {
                product_id: product.id,
                product_title: product.title,
                product_sku: product.sku || "-",
                qty_ordered: 1,
                unit_price: Number(product.buy_price) || 0,
            },
        ]);
    };

    const removeItem = (index) => {
        setData(
            "items",
            data.items.filter((_, i) => i !== index)
        );
    };

    const updateItem = (index, key, value) => {
        const items = [...data.items];
        items[index] = { ...items[index], [key]: key === "qty_ordered" ? parseInt(value) || 0 : Number(value) || 0 };
        setData("items", items);
    };

    const submit = (e) => {
        e.preventDefault();
        if (data.items.length === 0) {
            toast.error("Tambahkan minimal satu item.");
            return;
        }
        post(route("purchase-orders.store"), {
            onError: () => toast.error("Gagal membuat purchase order"),
        });
    };

    const total = data.items.reduce((sum, item) => sum + item.qty_ordered * item.unit_price, 0);

    return (
        <>
            <Head title="Buat Purchase Order" />
            <div className="mb-6">
                <Link
                    href={route("purchase-orders.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />
                    Kembali ke daftar PO
                </Link>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Buat Purchase Order</h1>
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Informasi PO</h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <Field label="Supplier">
                                <Select
                                    value={data.supplier_id}
                                    onChange={(e) => setData("supplier_id", e.target.value)}
                                    className="h-11"
                                >
                                    <option value="">Pilih Supplier</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Tujuan Gudang">
                                <Select
                                    value={data.warehouse_id}
                                    onChange={(e) => setData("warehouse_id", e.target.value)}
                                    className="h-11"
                                >
                                    <option value="">Pilih Gudang</option>
                                    {warehouses.map((w) => (
                                        <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Nomor Dokumen">
                                <Input
                                    type="text"
                                    value={data.document_number}
                                    onChange={(e) => setData("document_number", e.target.value)}
                                    placeholder="Kosongkan untuk auto-generate"
                                    className="h-11"
                                />
                            </Field>
                            <Field label="Catatan" error={errors.notes}>
                                <Input
                                    type="text"
                                    value={data.notes}
                                    onChange={(e) => setData("notes", e.target.value)}
                                    placeholder="Catatan PO"
                                    className="h-11"
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Item Pembelian</h2>
                        <div className="mb-4 flex gap-3">
                            <Field label="Cari Produk" className="flex-1">
                                <SearchInput
                                    value={searchProduct}
                                    onChange={(e) => setSearchProduct(e.target.value)}
                                    label="Cari produk untuk ditambahkan"
                                    placeholder="Cari produk untuk ditambahkan..."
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
                                        onClick={() => addItem(product)}
                                        className="!h-auto justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-left hover:border-primary-200 hover:bg-primary-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-700 dark:hover:bg-primary-950/20"
                                    >
                                        <div>
                                            <p className="font-medium text-slate-800 dark:text-slate-200">{product.title}</p>
                                            <p className="text-xs text-slate-500">{product.sku || "-"} &bull; Stok: {product.stock}</p>
                                        </div>
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            {formatCurrency(product.buy_price)}
                                        </span>
                                    </Button>
                                ))}
                            </div>
                        )}
                        {data.items.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 dark:border-slate-700">
                                            <th className="px-3 py-2 text-left font-semibold text-slate-700 dark:text-slate-200">Produk</th>
                                            <th className="px-3 py-2 text-right font-semibold text-slate-700 dark:text-slate-200">Qty</th>
                                            <th className="px-3 py-2 text-right font-semibold text-slate-700 dark:text-slate-200">Harga</th>
                                            <th className="px-3 py-2 text-right font-semibold text-slate-700 dark:text-slate-200">Subtotal</th>
                                            <th className="w-16 px-3 py-2"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.items.map((item, index) => (
                                            <tr key={index} className="border-b border-slate-100 dark:border-slate-800">
                                                <td className="px-3 py-3">
                                                    <p className="font-medium text-slate-800 dark:text-slate-200">{item.product_title}</p>
                                                    <p className="text-xs text-slate-500">{item.product_sku}</p>
                                                </td>
                                                <td className="px-3 py-3 text-right">
                                                    <Input
                                                        type="number"
                                                        min="1"
                                                        aria-label={`Qty ${item.product_title}`}
                                                        value={item.qty_ordered}
                                                        onChange={(e) => updateItem(index, "qty_ordered", e.target.value)}
                                                        className="h-10 w-20 text-right"
                                                    />
                                                </td>
                                                <td className="px-3 py-3 text-right">
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="100"
                                                        aria-label={`Harga ${item.product_title}`}
                                                        value={item.unit_price}
                                                        onChange={(e) => updateItem(index, "unit_price", e.target.value)}
                                                        className="h-10 w-28 text-right"
                                                    />
                                                </td>
                                                <td className="px-3 py-3 text-right font-medium text-slate-800 dark:text-slate-200">
                                                    {formatCurrency(item.qty_ordered * item.unit_price)}
                                                </td>
                                                <td className="px-3 py-3 text-center">
                                                    <IconButton
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        label={`Hapus ${item.product_title}`}
                                                        onClick={() => removeItem(index)}
                                                        className="text-slate-400 hover:text-danger-600"
                                                    >
                                                        <IconTrash size={16} />
                                                    </IconButton>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="border-t-2 border-slate-200 dark:border-slate-700">
                                            <td colSpan={3} className="px-3 py-3 text-right font-bold text-slate-800 dark:text-slate-200">Total</td>
                                            <td className="px-3 py-3 text-right font-bold text-primary-600 dark:text-primary-400">{formatCurrency(total)}</td>
                                            <td></td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                                <IconPackage size={40} className="mx-auto text-slate-300 dark:text-slate-600" />
                                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Cari produk di atas untuk ditambahkan ke PO.</p>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route("purchase-orders.index")}
                            className={buttonStyles({
                                variant: "secondary",
                                className: "rounded-xl px-6",
                            })}
                        >
                            Batal
                        </Link>
                        <Button
                            type="submit"
                            loading={processing}
                            disabled={processing}
                        >
                            <IconPlus size={18} />
                            {processing ? "Menyimpan..." : "Simpan PO"}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;

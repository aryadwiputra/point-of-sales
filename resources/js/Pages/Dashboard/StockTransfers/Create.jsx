import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, useForm } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import { IconArrowLeft, IconArrowsLeftRight, IconPlus, IconTrash, IconPackage } from "@tabler/icons-react";
import toast from "react-hot-toast";

export default function Create({ warehouses, products }) {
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
            toast.error("Produk sudah ada di daftar.");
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
            toast.error("Tambahkan minimal satu item.");
            return;
        }
        if (data.source_warehouse_id === data.destination_warehouse_id) {
            toast.error("Gudang asal dan tujuan harus berbeda.");
            return;
        }
        post(route("stock-transfers.store"), {
            onError: () => toast.error("Gagal membuat transfer"),
        });
    };

    const warehousesExcept = (excludeId) => warehouses.filter((w) => String(w.id) !== String(excludeId));

    return (
        <>
            <Head title="Transfer Stok Baru" />
            <div className="mb-6">
                <Link href={route("stock-transfers.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600">
                    <IconArrowLeft size={16} /> Kembali ke daftar transfer
                </Link>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Transfer Stok Baru</h1>
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Informasi Transfer</h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <Field label="Gudang Asal" error={errors.source_warehouse_id}>
                                <Select
                                    value={data.source_warehouse_id}
                                    onChange={(e) => setData({ ...data, source_warehouse_id: e.target.value })}
                                    className="h-11"
                                >
                                    <option value="">Pilih Gudang</option>
                                    {warehouses.map((w) => (<option key={w.id} value={w.id}>{w.code} — {w.name}</option>))}
                                </Select>
                            </Field>
                            <Field label="Gudang Tujuan" error={errors.destination_warehouse_id}>
                                <Select
                                    value={data.destination_warehouse_id}
                                    onChange={(e) => setData({ ...data, destination_warehouse_id: e.target.value })}
                                    className="h-11"
                                >
                                    <option value="">Pilih Gudang</option>
                                    {warehousesExcept(data.source_warehouse_id).map((w) => (<option key={w.id} value={w.id}>{w.code} — {w.name}</option>))}
                                </Select>
                            </Field>
                            <Field label="Nomor Dokumen">
                                <Input
                                    type="text"
                                    value={data.document_number}
                                    onChange={(e) => setData("document_number", e.target.value)}
                                    placeholder="Kosongkan auto-generate"
                                    className="h-11"
                                />
                            </Field>
                            <Field label="Catatan">
                                <Input
                                    type="text"
                                    value={data.notes}
                                    onChange={(e) => setData("notes", e.target.value)}
                                    placeholder="Opsional"
                                    className="h-11"
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Item Transfer</h2>
                        <div className="mb-4">
                            <Field label="Cari Produk">
                                <SearchInput
                                    value={searchProduct}
                                    onChange={(e) => setSearchProduct(e.target.value)}
                                    label="Cari produk untuk ditambahkan"
                                    placeholder="Cari produk untuk ditambahkan..."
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
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 dark:border-slate-700">
                                            <th className="px-3 py-2 text-left font-semibold text-slate-700 dark:text-slate-200">Produk</th>
                                            <th className="px-3 py-2 text-right font-semibold text-slate-700 dark:text-slate-200">Qty</th>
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
                                                        value={item.qty}
                                                        onChange={(e) => updateItem(index, e.target.value)}
                                                        className="h-10 w-20 text-right"
                                                    />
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
                                </table>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                                <IconPackage size={40} className="mx-auto text-slate-300 dark:text-slate-600" />
                                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Cari produk di atas untuk ditambahkan ke transfer.</p>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3">
                        <Link href={route("stock-transfers.index")} className={buttonStyles({ variant: "secondary" })}>Batal</Link>
                        <Button type="submit" loading={processing} disabled={processing}>
                            <IconPlus size={18} />
                            {processing ? "Menyimpan..." : "Simpan Draft"}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;

import { useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { IconArrowLeft, IconTrash } from "@tabler/icons-react";
import toast from "react-hot-toast";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import PromptDialog from "@/Components/UI/PromptDialog";
import SearchInput from "@/Components/UI/SearchInput";

const formatPrice = (v = 0) => Number(v).toLocaleString("id-ID");

export default function PriceListItems({ priceList, products }) {
    const { flash } = usePage().props;
    const [search, setSearch] = useState("");
    const [promptProduct, setPromptProduct] = useState(null);
    const [confirming, setConfirming] = useState(null);
    if (flash?.success) toast.success(flash.success);

    const filtered = products.filter(p => p.title.toLowerCase().includes(search.toLowerCase()) || (p.sku || "").includes(search));
    const existingProductIds = priceList.items.map(i => i.product_id);

    const addPrice = (product) => {
        setPromptProduct(product);
    };

    const submitPrice = (price) => {
        router.post(route("price-lists.items.update", priceList.id), { product_id: promptProduct.id, price: parseInt(price) });
        setPromptProduct(null);
    };

    const removeItem = () => {
        router.delete(route("price-lists.items.destroy", [priceList.id, confirming.product_id]));
        setConfirming(null);
    };

    return (
        <>
            <Head title={`Price List: ${priceList.name}`} />
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Link
                        href={route("price-lists.index")}
                        aria-label="Kembali ke price list"
                        className={buttonStyles({ variant: "ghost", size: "sm", iconOnly: true })}
                    >
                        <IconArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold">{priceList.name}</h1>
                        <p className="text-sm text-slate-500">{priceList.items.length} produk</p>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                    <h3 className="font-semibold mb-3">Tambah Harga</h3>
                    <SearchInput
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        label="Cari produk"
                        placeholder="Cari produk..."
                        className="mb-3"
                        inputClassName="h-11"
                    />
                    {search && filtered.filter(p => !existingProductIds.includes(p.id)).slice(0, 10).map(p => (
                        <Button key={p.id} type="button" variant="ghost" fullWidth onClick={() => addPrice(p)} className="!h-auto justify-between px-4 py-3 hover:bg-slate-50">
                            <span>{p.title} <span className="text-slate-400">({p.sku || "-"})</span></span>
                            <span className="text-primary-500 font-medium">{formatPrice(p.sell_price)}</span>
                        </Button>
                    ))}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {priceList.items.length > 0 ? (
                        <div className="divide-y">
                            {priceList.items.map(item => (
                                <div key={item.id} className="p-4 flex items-center gap-4">
                                    <div className="flex-1">
                                        <p className="font-semibold">{item.product?.title || "-"}</p>
                                        <p className="text-sm text-slate-500">{item.product?.sku || "-"} • Harga normal: {formatPrice(item.product?.sell_price)}</p>
                                    </div>
                                    <span className="font-bold text-primary-600">{formatPrice(item.price)}</span>
                                    <IconButton
                                        label={`Hapus ${item.product?.title || "item"}`}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setConfirming(item)}
                                        className="text-danger-500 hover:bg-danger-50"
                                    >
                                        <IconTrash size={18} />
                                    </IconButton>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-slate-400">Belum ada item. Cari produk di atas untuk menambah.</div>
                    )}
                </div>

                <PromptDialog
                    open={Boolean(promptProduct)}
                    onClose={() => setPromptProduct(null)}
                    onSubmit={submitPrice}
                    title="Tambah Harga"
                    label={`Harga untuk ${promptProduct?.title ?? ""}`}
                    defaultValue={String(promptProduct?.sell_price ?? "")}
                />

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={removeItem}
                    title="Hapus Item"
                    description={`Hapus ${confirming?.product?.title} dari price list?`}
                />
            </div>
        </>
    );
}

PriceListItems.layout = (page) => <DashboardLayout children={page} />;
import { useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { IconArrowLeft, IconTrash } from "@tabler/icons-react";
import toast from "react-hot-toast";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import PageHeader from "@/Components/UI/PageHeader";
import PromptDialog from "@/Components/UI/PromptDialog";
import SearchInput from "@/Components/UI/SearchInput";
import { formatNumber } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function PriceListItems({ priceList, products }) {
    const { t } = useTranslation();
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
                <PageHeader
                    title={priceList.name}
                    description={t("priceLists.productCount", { count: priceList.items.length })}
                    actions={
                        <Link
                            href={route("price-lists.index")}
                            aria-label={t("priceLists.backToPriceList")}
                            className={buttonStyles({ variant: "ghost", size: "sm", iconOnly: true })}
                        >
                            <IconArrowLeft size={20} />
                        </Link>
                    }
                />

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                    <h3 className="font-semibold mb-3">{t("priceLists.addPrice")}</h3>
                    <SearchInput
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        label={t("priceLists.searchProduct")}
                        placeholder={t("priceLists.searchProductPlaceholder")}
                        className="mb-3"
                        inputClassName="h-11"
                    />
                    {search && filtered.filter(p => !existingProductIds.includes(p.id)).slice(0, 10).map(p => (
                        <Button key={p.id} type="button" variant="ghost" fullWidth onClick={() => addPrice(p)} className="!h-auto justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800">
                            <span>{p.title} <span className="text-slate-400">({p.sku || "-"})</span></span>
                            <span className="text-primary-500 font-medium">{formatNumber(p.sell_price)}</span>
                        </Button>
                    ))}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {priceList.items.length > 0 ? (
                        <div className="divide-y">
                            {priceList.items.map(item => (
                                <div key={item.id} className="p-4 flex items-center gap-4">
                                    <div className="flex-1">
                                        <p className="font-semibold">{item.product?.title || "-"}</p>
                                        <p className="text-sm text-slate-500">{item.product?.sku || "-"} • Harga normal: {formatNumber(item.product?.sell_price)}</p>
                                    </div>
                                    <span className="font-bold text-primary-600">{formatNumber(item.price)}</span>
                                    <IconButton
                                        label={t("common.a11y.deleteName", { name: item.product?.title || "item" })}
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
                        <div className="p-8 text-center text-slate-400">{t("priceLists.emptyItems")}</div>
                    )}
                </div>

                <PromptDialog
                    open={Boolean(promptProduct)}
                    onClose={() => setPromptProduct(null)}
                    onSubmit={submitPrice}
                    title={t("priceLists.addPrice")}
                    label={t("priceLists.priceFor", { name: promptProduct?.title ?? "" })}
                    defaultValue={String(promptProduct?.sell_price ?? "")}
                />

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={removeItem}
                    title={t("priceLists.deleteItem")}
                    description={t("priceLists.deleteItemDescription", { name: confirming?.product?.title })}
                />
            </div>
        </>
    );
}

PriceListItems.layout = (page) => <DashboardLayout children={page} />;
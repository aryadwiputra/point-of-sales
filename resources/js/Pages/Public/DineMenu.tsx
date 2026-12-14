import { useState } from "react";
import { Head, router } from "@inertiajs/react";
import { IconShoppingCart, IconMinus, IconPlus } from "@tabler/icons-react";
import toast from "react-hot-toast";
import ModifierModal from "@/Components/POS/ModifierModal";
import PageHeader from "@/Components/UI/PageHeader";
import Button, { IconButton } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Modal from "@/Components/UI/Modal";
import Textarea from "@/Components/UI/Textarea";
import { formatCurrency, formatNumber } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function DineMenu({ table, categories, products, selfOrderEnabled, payOnlineEnabled, storeName }) {
    const { t } = useTranslation();
    const [cart, setCart] = useState([]);
    const [activeCategory, setActiveCategory] = useState("all");
    const [notes, setNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [modalProduct, setModalProduct] = useState(null);
    const [cartOpen, setCartOpen] = useState(false);

    const optionsFor = (product) =>
        (product?.modifier_groups || []).flatMap(
            (group) => group.modifiers ?? group.options ?? []
        );

    const lineKey = (productId, modifierIds) =>
        `${productId}:${[...(modifierIds || [])].sort((a, b) => a - b).join(",")}`;

    const priceForLine = (item) => {
        const product = products.find((candidate) => candidate.id === item.product_id);
        if (!product) return 0;

        const delta = (item.modifier_ids || []).reduce((total, id) => {
            const option = optionsFor(product).find((candidate) => candidate.id === id);
            return total + Number(option?.price_delta || 0);
        }, 0);

        return (Number(product.sell_price) + delta) * Number(item.qty);
    };

    const addLine = (productId, modifierIds = [], note = "") => {
        setCart((current) => {
            const key = lineKey(productId, modifierIds);
            const index = current.findIndex(
                (item) =>
                    lineKey(item.product_id, item.modifier_ids) === key &&
                    (item.note || "") === note
            );

            if (index >= 0) {
                const next = [...current];
                next[index] = { ...next[index], qty: next[index].qty + 1 };
                return next;
            }

            return [...current, { product_id: productId, qty: 1, note, modifier_ids: modifierIds }];
        });
    };

    const addItem = (product) => {
        if (product.has_modifiers) {
            setModalProduct(product);
            return;
        }

        addLine(product.id, [], "");
    };

    const removeItem = (line) => {
        setCart((current) => {
            const key = lineKey(line.product_id, line.modifier_ids);
            const index = current.findIndex(
                (item) =>
                    lineKey(item.product_id, item.modifier_ids) === key &&
                    (item.note || "") === (line.note || "")
            );

            if (index < 0) return current;

            const next = [...current];

            if (next[index].qty > 1) {
                next[index] = { ...next[index], qty: next[index].qty - 1 };
            } else {
                next.splice(index, 1);
            }

            return next;
        });
    };

    const cartTotal = () => cart.reduce((total, item) => total + priceForLine(item), 0);

    const cartCount = () => cart.reduce((s, i) => s + i.qty, 0);

    const getQty = (productId) =>
        cart
            .filter((item) => item.product_id === productId)
            .reduce((total, item) => total + Number(item.qty), 0);

    const handleSubmit = (paymentOption) => {
        if (!selfOrderEnabled) {
            toast.error(t("publicOrder.selfOrderDisabled"));
            return;
        }
        if (cart.length === 0) {
            toast.error(t("publicOrder.selectAtLeastOne"));
            return;
        }
        setSubmitting(true);
        router.post(
            route("dine-order.store", table.token),
            { items: cart, notes, payment_option: paymentOption },
            {
                onSuccess: () => setSubmitting(false),
                onError: () => {
                    toast.error(t("publicOrder.submitFailed"));
                    setSubmitting(false);
                },
            }
        );
    };

    const filtered = activeCategory === "all" ? products : products.filter((p) => p.category_id === Number(activeCategory));

    return (
        <>
            <Head title={t("publicOrder.menuTitle", { table: table.name, storeName })} />
            <div className="min-h-screen bg-slate-50 flex flex-col">
                <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
                    <div className="max-w-lg mx-auto px-4 py-3">
                        <PageHeader
                            title={storeName}
                            description={`${t("publicOrder.table", { name: table.name })}${table.area_name ? ` · ${table.area_name}` : ""}`}
                            actions={
                                <Button variant="ghost" size="sm" onClick={() => window.history.back()} className="text-sm text-slate-500">
                                    {t("common.buttons.back")}
                                </Button>
                            }
                        />
                    </div>
                </header>

                <main className="flex-1 max-w-lg mx-auto w-full px-4 py-4 pb-28">
                    <div className="flex gap-2 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-hide">
                        <Button
                            size="sm"
                            variant={activeCategory === "all" ? "primary" : "secondary"}
                            onClick={() => setActiveCategory("all")}
                            className="h-auto flex-shrink-0 rounded-full px-3 py-1.5 text-sm"
                        >
                            {t("common.labels.all")}
                        </Button>
                        {categories.map((cat) => (
                            <Button
                                key={cat.id}
                                size="sm"
                                variant={activeCategory === cat.id ? "primary" : "secondary"}
                                onClick={() => setActiveCategory(cat.id)}
                                className="h-auto flex-shrink-0 rounded-full px-3 py-1.5 text-sm"
                            >
                                {cat.name}
                            </Button>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-4">
                        {filtered.map((product) => {
                            const qty = getQty(product.id);
                            return (
                                <div key={product.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                                    {product.image ? (
                                        <img src={product.image} alt={product.title} className="w-full aspect-square object-cover" loading="lazy" />
                                    ) : (
                                        <div className="w-full aspect-square bg-slate-100 flex items-center justify-center">
                                            <span className="text-slate-300 text-4xl font-bold">{product.title?.[0] ?? "?"}</span>
                                        </div>
                                    )}
                                    <div className="p-3">
                                        <h3 className="font-medium text-slate-800 text-sm line-clamp-2">{product.title}</h3>
                                        <p className="text-primary-600 font-semibold text-sm mt-1">{formatCurrency(product.sell_price)}</p>
                                        <div className="mt-2 flex items-center justify-between">
                                            {qty === 0 ? (
                                                <Button
                                                    size="sm"
                                                    fullWidth
                                                    onClick={() => addItem(product)}
                                                    className="h-auto py-1.5 text-xs"
                                                >
                                                    + {t("common.buttons.add")}
                                                </Button>
                                            ) : (
                                                <div className="flex items-center gap-2 w-full">
                                                    <IconButton
                                                        variant="secondary"
                                                        size="sm"
                                                        label={t("publicOrder.decrease")}
                                                        onClick={() => removeItem(cart.find((item) => item.product_id === product.id))}
                                                        className="h-7 w-7"
                                                    >
                                                        <IconMinus size={14} />
                                                    </IconButton>
                                                    <span className="flex-1 text-center font-semibold text-sm">{qty}</span>
                                                    <IconButton
                                                        variant="primary"
                                                        size="sm"
                                                        label={t("publicOrder.increase")}
                                                        onClick={() => addItem(product)}
                                                        className="h-7 w-7"
                                                    >
                                                        <IconPlus size={14} />
                                                    </IconButton>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </main>

                {cart.length > 0 && (
                    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-lg z-30">
                        <div className="max-w-lg mx-auto px-4 py-3">
                            <Button
                                fullWidth
                                onClick={() => setCartOpen(true)}
                                className="h-auto justify-between rounded-xl px-4 py-3"
                            >
                                <div className="flex items-center gap-3">
                                    <IconShoppingCart size={20} />
                                    <span className="font-medium">{cartCount()} item</span>
                                </div>
                                <span className="font-bold">{formatCurrency(cartTotal())}</span>
                            </Button>
                        </div>
                    </div>
                )}

                <Modal
                    open={cartOpen}
                    onClose={() => setCartOpen(false)}
                    title={t("publicOrder.orderTitle")}
                    size="lg"
                >
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                        {cart.map((item) => {
                            return (
                                <div key={`${item.product_id}-${(item.modifier_ids || []).join("-")}-${item.note || ""}`} className="flex items-start justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-slate-900">
                                            {products.find((p) => p.id === item.product_id)?.title}
                                        </p>
                                        {(item.modifier_ids || []).length > 0 && (
                                            <p className="text-xs text-slate-500">
                                                {optionsFor(products.find((p) => p.id === item.product_id))
                                                    .filter((option) => item.modifier_ids.includes(option.id))
                                                    .map((option) => option.name)
                                                    .join(", ")}
                                            </p>
                                        )}
                                        {item.note && (
                                            <p className="text-xs italic text-slate-500">
                                                {t("publicOrder.noteInline", { note: item.note })}
                                            </p>
                                        )}
                                        <p className="text-xs text-slate-500">
                                            Rp{formatNumber(priceForLine(item) / item.qty)} × {item.qty}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <IconButton
                                            variant="secondary"
                                            size="sm"
                                            label={t("publicOrder.decrease")}
                                            onClick={() => removeItem(item)}
                                            className="h-7 w-7"
                                        >
                                            −
                                        </IconButton>
                                        <span className="text-sm font-medium w-5 text-center">
                                            {item.qty}
                                        </span>
                                        <IconButton
                                            variant="secondary"
                                            size="sm"
                                            label={t("publicOrder.increase")}
                                            onClick={() => addLine(item.product_id, item.modifier_ids || [], item.note || "")}
                                            className="h-7 w-7"
                                        >
                                            +
                                        </IconButton>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200">
                        <Field label={t("publicOrder.noteTitle")}>
                            <Textarea
                                placeholder={t("publicOrder.notePlaceholder")}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={2}
                            />
                        </Field>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                        <div className="flex justify-between font-semibold">
                            <span>{t("common.labels.total")}</span>
                            <span>{formatCurrency(cartTotal())}</span>
                        </div>
                        <Button
                            fullWidth
                            onClick={() => {
                                setCartOpen(false);
                                handleSubmit("pay_at_counter");
                            }}
                            disabled={submitting}
                        >
                            {submitting ? t("publicOrder.submitting") : t("publicOrder.submit")}
                        </Button>
                        {payOnlineEnabled && (
                            <Button
                                fullWidth
                                variant="secondary"
                                onClick={() => {
                                    setCartOpen(false);
                                    handleSubmit("pay_online");
                                }}
                                disabled={submitting}
                            >
                                {submitting ? t("publicOrder.submitting") : t("publicOrder.payOnline")}
                            </Button>
                        )}
                    </div>
                </Modal>

                <ModifierModal
                    show={Boolean(modalProduct)}
                    product={modalProduct}
                    unit={null}
                    onClose={() => setModalProduct(null)}
                    onConfirm={({ product, modifierIds, note }) => {
                        addLine(product.id, modifierIds, note || "");
                        setModalProduct(null);
                    }}
                />
            </div>
        </>
    );
}
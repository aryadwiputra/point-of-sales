import { useCallback, useState } from "react";
import { router } from "@inertiajs/react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import useBarcodeScanner from "@/Hooks/useBarcodeScanner";
import type { ProductEntity } from "@/Types";

type CartUnit = { unit_id?: number; code?: string; sell_price?: number };
type CartExtras = { modifier_ids?: number[]; note?: string | null };
type CartItem = {
    id: number;
    product?: { id?: number } | null;
    unit_id?: number;
    modifiers?: { id: number }[];
    note?: string | null;
    qty?: number;
};

export default function usePosCart({
    products,
    carts,
    offline = false,
}: {
    products: ProductEntity[];
    carts: CartItem[];
    offline?: boolean;
}) {
    const { t } = useTranslation();
    const [addingProductId, setAddingProductId] = useState(null);
    const [, setRemovingItemId] = useState(null);
    const [modifierTarget, setModifierTarget] = useState(null);
    const [, setUpdatingCartId] = useState(null);
    const [isHolding, setIsHolding] = useState(false);

    // While offline the local cart (useOfflineCartFlow) owns the handlers; the
    // server cart stays idle so neither the scanner nor a stale button double-fires.
    const serverCartEnabled = !offline;

    const handleAddToCart = useCallback(async (product: ProductEntity, unit: CartUnit | null = null, extras: CartExtras = {}) => {
        if (!product?.id || !serverCartEnabled) return;

        if (!navigator.onLine) {
            toast.error(
                t("transactions.offlineNote")
            );
            return;
        }

        let targetUrl = null;
        try {
            targetUrl = route("transactions.addToCart");
        } catch (error) {
            console.error(t("transactions.addToCartUrlFailed"), error);
            toast.error(t("transactions.reloadFailed"));
            return;
        }

        setAddingProductId(product.id);

        router.post(
            targetUrl,
            {
                product_id: product.id,
                sell_price: unit ? unit.sell_price : product.sell_price,
                qty: 1,
                unit_id: unit ? unit.unit_id : undefined,
                modifier_ids: extras.modifier_ids ?? [],
                note: extras.note ?? null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(t("transactions.addedProduct", { title: product.title, code: unit?.code }));
                },
                onError: (errors) => {
                    const message =
                        errors?.cart?.[0] ||
                        errors?.message ||
                        t("transactions.addFailed");
                    toast.error(message);
                },
                onFinish: () => {
                    setAddingProductId(null);
                },
            }
        );
    }, [serverCartEnabled, t]);

    const handleSelectModifiers = useCallback((product, unit = null) => {
        setModifierTarget({ product, unit, modifierIds: [], note: null });
    }, []);

    const handleBarcodeScan = useCallback(
        (barcode) => {
            const product = products.find(
                (p) => p.barcode?.toLowerCase() === barcode.toLowerCase()
            );

            if (product) {
                if (product.track_stock === false || product.stock > 0) {
                    if (product.has_modifiers) {
                        handleSelectModifiers(product);
                    } else {
                        handleAddToCart(product);
                        toast.success(t("transactions.addedBarcode", { title: product.title }));
                    }
                } else {
                    toast.error(t("transactions.outOfStock", { title: product.title }));
                }
            } else {
                toast.error(t("transactions.notFoundProduct", { barcode }));
            }
        },
        [products, handleAddToCart, handleSelectModifiers, t]
    );

    useBarcodeScanner(handleBarcodeScan, {
        enabled: serverCartEnabled,
        minLength: 3,
    });

    const handleConfirmModifiers = ({ product, unit, modifierIds, note }) => {
        handleAddToCart(product, unit, { modifier_ids: modifierIds, note });
        setModifierTarget(null);
    };

    const handleEditModifiers = (item) => {
        const fullProduct = products.find(
            (candidate) => Number(candidate.id) === Number(item.product?.id)
        );

        if (!fullProduct) {
            toast.error(t("transactions.productNotFound"));
            return;
        }

        const unit =
            fullProduct.units?.find(
                (candidate) =>
                    !candidate.is_base &&
                    Number(candidate.unit_id) === Number(item.unit_id)
            ) || null;
        const modifierIds = (item.modifiers || [])
            .map((modifier) => Number(modifier.modifier_id))
            .filter(Boolean);

        setRemovingItemId(item.id);

        router.delete(route("transactions.destroyCart", item.id), {
            preserveScroll: true,
            onSuccess: () => {
                setRemovingItemId(null);
                setModifierTarget({
                    product: fullProduct,
                    unit,
                    modifierIds,
                    note: item.note || null,
                });
            },
            onError: () => {
                toast.error(t("transactions.editFailed"));
                setRemovingItemId(null);
            },
        });
    };

    const handleUpdateQty = (cartId, newQty) => {
        if (newQty < 1) return;
        setUpdatingCartId(cartId);

        router.patch(
            route("transactions.updateCart", cartId),
            { qty: newQty },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setUpdatingCartId(null);
                },
                onError: (errors) => {
                    toast.error(errors?.message || t("transactions.qtyFailed"));
                    setUpdatingCartId(null);
                },
            }
        );
    };

    const handleHoldCart = async (label = null) => {
        if (carts.length === 0) {
            toast.error(t("transactions.cartEmptyNoPeriod"));
            return;
        }

        setIsHolding(true);

        router.post(
            route("transactions.hold"),
            { label },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(t("transactions.heldSuccess"));
                    setIsHolding(false);
                },
                onError: (errors) => {
                    toast.error(errors?.message || t("transactions.holdFailed"));
                    setIsHolding(false);
                },
            }
        );
    };

    const handleRemoveFromCart = (cartId) => {
        setRemovingItemId(cartId);

        router.delete(route("transactions.destroyCart", cartId), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t("transactions.removedFromCart"));
                setRemovingItemId(null);
            },
            onError: () => {
                toast.error(t("pos.removeItemFailed"));
                setRemovingItemId(null);
            },
        });
    };

    return {
        addingProductId,
        handleAddToCart,
        modifierTarget,
        setModifierTarget,
        handleSelectModifiers,
        handleConfirmModifiers,
        handleEditModifiers,
        handleUpdateQty,
        handleHoldCart,
        handleRemoveFromCart,
        handleBarcodeScan,
        isHolding,
    };
}
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import useBarcodeScanner from "@/Hooks/useBarcodeScanner";
import type { ProductEntity } from "@/Types";
import {
    getOfflineCart,
    putOfflineCartItems,
    clearOfflineCart,
} from "@/Utils/offlineDb";
import {
    buildOfflineCartLine,
    mergeOfflineCartLine,
    offlineCartSubtotal,
} from "../posMath";

type Unit = { unit_id?: number; code?: string; sell_price?: number; is_base?: boolean };

type ModifierOption = { id: number; name: string; price_delta: number };

/**
 * Resolve modifier ids to modifier objects from the product's modifier groups,
 * so an offline cart line carries name + price_delta for rendering and totals.
 */
function resolveModifiers(product: ProductEntity, modifierIds: number[]): ModifierOption[] {
    const options = new Map<number, ModifierOption>();
    // ProductEntity is structural (index-signature); modifier_groups is a known
    // POS-only field the shared type does not model.
    const groups = (product?.modifier_groups ?? []) as { options?: ModifierOption[] }[];

    for (const group of groups) {
        for (const modifier of group.options ?? []) {
            options.set(modifier.id, {
                id: modifier.id,
                name: modifier.name,
                price_delta: Number(modifier.price_delta ?? 0),
            });
        }
    }

    return modifierIds
        .map((id) => options.get(id))
        .filter((modifier): modifier is ModifierOption => Boolean(modifier));
}

/**
 * Offline cart flow for the POS (Phase B).
 *
 * Owns the local cart used while the cashier is offline: it mirrors the server
 * cart shape (`{ id, qty, price, product, modifiers, note }`) so the POS
 * renders it unchanged, persists mutations to IndexedDB so a refresh or
 * reconnect never loses a draft, and exposes the same handler surface as
 * usePosCart so the page can switch between the two on connectivity.
 */
export default function useOfflineCartFlow({
    products,
    enabled = true,
}: {
    products: ProductEntity[];
    enabled?: boolean;
}) {
    const { t } = useTranslation();
    const [cart, setCart] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [addingProductId, setAddingProductId] = useState(null);
    const [modifierTarget, setModifierTarget] = useState(null);

    useEffect(() => {
        if (!enabled) return;

        let cancelled = false;

        getOfflineCart()
            .then((items) => {
                if (!cancelled) setCart(items);
            })
            .catch(() => {
                // IndexedDB unavailable — start with an empty cart.
            })
            .finally(() => {
                if (!cancelled) setLoaded(true);
            });

        return () => {
            cancelled = true;
        };
    }, [enabled]);

    const persist = useCallback((items) => {
        putOfflineCartItems(items).catch(() => {
            // Non-fatal: the cart still lives in memory this session.
        });
    }, []);

    const findProduct = useCallback(
        (id) => products.find((candidate) => Number(candidate.id) === Number(id)),
        [products]
    );

    const addLine = useCallback(
        (product: ProductEntity, unit: Unit | null = null, qty = 1, extras: { modifiers?: { id: number; name: string; price_delta: number }[]; note?: string | null } = {}) => {
            if (!product?.id) return;

            setCart((items) => {
                const line = buildOfflineCartLine(product, unit, qty, extras);
                const next = mergeOfflineCartLine(items, line);
                persist(next);

                return next;
            });
        },
        [persist]
    );

    const addProductToCart = useCallback(
        (product: ProductEntity, unit: Unit | null = null, extras: { modifier_ids?: number[]; note?: string | null } = {}) => {
            if (!product?.id) return;

            setAddingProductId(product.id);
            const modifiers = resolveModifiers(product, extras.modifier_ids ?? []);
            addLine(product, unit, 1, { modifiers, note: extras.note ?? null });
            toast.success(t("transactions.addedOffline", { title: product.title }));
            setAddingProductId(null);
        },
        [addLine, t]
    );

    const handleAddToCart = useCallback(
        (product: ProductEntity, unit: Unit | null = null, extras: { modifier_ids?: number[]; note?: string | null } = {}) => {
            if (!product?.id) return;

            const tracksStock = product.track_stock !== false;
            if (tracksStock && Number(product.stock) <= 0) {
                toast.error(t("transactions.outOfStock", { title: product.title }));

                return;
            }

            if (product.has_modifiers) {
                setModifierTarget({ product, unit, modifierIds: extras.modifier_ids ?? [], note: extras.note ?? null });

                return;
            }

            addProductToCart(product, unit, extras);
        },
        [addProductToCart, t]
    );

    const handleSelectModifiers = useCallback((product: ProductEntity, unit: Unit | null = null) => {
        setModifierTarget({ product, unit, modifierIds: [], note: null });
    }, []);

    const handleConfirmModifiers = useCallback(
        ({ product, unit, modifierIds, note }) => {
            addProductToCart(product, unit, { modifier_ids: modifierIds, note });
            setModifierTarget(null);
        },
        [addProductToCart]
    );

    const handleEditModifiers = useCallback(
        (item) => {
            const fullProduct = findProduct(item.product?.id);

            if (!fullProduct) {
                toast.error(t("transactions.productNotFound"));

                return;
            }

            const unit =
                fullProduct.units?.find(
                    (candidate) => !candidate.is_base && Number(candidate.unit_id) === Number(item.unit?.id)
                ) || null;
            const modifierIds = (item.modifiers || []).map((modifier) => Number(modifier.id)).filter(Boolean);

            setCart((items) => {
                const next = items.filter((entry) => entry.id !== item.id);
                persist(next);

                return next;
            });
            setModifierTarget({ product: fullProduct, unit, modifierIds, note: item.note || null });
        },
        [findProduct, persist, t]
    );

    const handleUpdateQty = useCallback(
        (id, qty) => {
            if (Number(qty) < 1) return;

            setCart((items) => {
                const next = items.map((item) =>
                    item.id === id
                        ? { ...item, qty: Number(qty), price: item.unit_price * Number(qty) }
                        : item
                );
                persist(next);

                return next;
            });
        },
        [persist]
    );

    const handleRemoveFromCart = useCallback(
        (id) => {
            setCart((items) => {
                const next = items.filter((item) => item.id !== id);
                persist(next);

                return next;
            });
        },
        [persist]
    );

    const clearCart = useCallback(() => {
        setCart([]);
        clearOfflineCart().catch(() => {});
    }, []);

    const handleHoldCart = useCallback(() => {
        toast.error(t("transactions.holdOfflineUnavailable"));
    }, [t]);

    const handleBarcodeScan = useCallback(
        (barcode: string) => {
            const product = products.find(
                (candidate) => candidate.barcode?.toLowerCase() === barcode.toLowerCase()
            );

            if (!product) {
                toast.error(t("transactions.notFoundProduct", { barcode }));

                return;
            }

            if (product.has_modifiers) {
                handleSelectModifiers(product);

                return;
            }

            addProductToCart(product);
        },
        [products, addProductToCart, handleSelectModifiers, t]
    );

    // The scanner only drives the offline cart while offline; the server cart
    // (usePosCart) owns scanning when online, so exactly one is live.
    useBarcodeScanner(handleBarcodeScan, { enabled, minLength: 3 });

    const cartCount = useMemo(
        () => cart.reduce((total, item) => total + Number(item.qty), 0),
        [cart]
    );

    return {
        cart,
        loaded,
        cartCount,
        subtotal: offlineCartSubtotal(cart),
        isEmpty: cart.length === 0,
        addingProductId,
        modifierTarget,
        setModifierTarget,
        handleAddToCart,
        handleSelectModifiers,
        handleConfirmModifiers,
        handleEditModifiers,
        handleUpdateQty,
        handleRemoveFromCart,
        handleHoldCart,
        handleBarcodeScan,
        clearCart,
        isHolding: false,
    };
}
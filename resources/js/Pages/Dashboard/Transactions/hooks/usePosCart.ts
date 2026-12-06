import { useCallback, useState } from "react";
import { router } from "@inertiajs/react";
import toast from "react-hot-toast";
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

export default function usePosCart({ products, carts }: { products: ProductEntity[]; carts: CartItem[] }) {
    const [addingProductId, setAddingProductId] = useState(null);
    const [, setRemovingItemId] = useState(null);
    const [modifierTarget, setModifierTarget] = useState(null);
    const [, setUpdatingCartId] = useState(null);
    const [isHolding, setIsHolding] = useState(false);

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
                        toast.success(`${product.title} ditambahkan (barcode)`);
                    }
                } else {
                    toast.error(`${product.title} stok habis`);
                }
            } else {
                toast.error(`Produk tidak ditemukan: ${barcode}`);
            }
        },
        [products]
    );

    useBarcodeScanner(handleBarcodeScan, {
        enabled: true,
        minLength: 3,
    });

    const handleAddToCart = async (product: ProductEntity, unit: CartUnit | null = null, extras: CartExtras = {}) => {
        if (!product?.id) return;

        if (!navigator.onLine) {
            toast.error(
                "Tidak ada koneksi internet — produk belum masuk keranjang. Coba lagi setelah tersambung."
            );
            return;
        }

        let targetUrl = null;
        try {
            targetUrl = route("transactions.addToCart");
        } catch (error) {
            console.error("Gagal membangun URL add to cart", error);
            toast.error("Aplikasi gagal memuat ulang. Muat ulang halaman lalu coba lagi.");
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
                    toast.success(`${product.title}${unit ? ` (${unit.code})` : ""} ditambahkan`);
                },
                onError: (errors) => {
                    const message =
                        errors?.cart?.[0] ||
                        errors?.message ||
                        "Gagal menambahkan produk";
                    toast.error(message);
                },
                onFinish: () => {
                    setAddingProductId(null);
                },
            }
        );
    };

    const handleSelectModifiers = (product, unit = null) => {
        setModifierTarget({ product, unit, modifierIds: [], note: null });
    };

    const handleConfirmModifiers = ({ product, unit, modifierIds, note }) => {
        handleAddToCart(product, unit, { modifier_ids: modifierIds, note });
        setModifierTarget(null);
    };

    const handleEditModifiers = (item) => {
        const fullProduct = products.find(
            (candidate) => Number(candidate.id) === Number(item.product?.id)
        );

        if (!fullProduct) {
            toast.error("Produk tidak ditemukan");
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
                toast.error("Gagal mengubah item");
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
                    toast.error(errors?.message || "Gagal update quantity");
                    setUpdatingCartId(null);
                },
            }
        );
    };

    const handleHoldCart = async (label = null) => {
        if (carts.length === 0) {
            toast.error("Keranjang kosong");
            return;
        }

        setIsHolding(true);

        router.post(
            route("transactions.hold"),
            { label },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Transaksi ditahan");
                    setIsHolding(false);
                },
                onError: (errors) => {
                    toast.error(errors?.message || "Gagal menahan transaksi");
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
                toast.success("Item dihapus dari keranjang");
                setRemovingItemId(null);
            },
            onError: () => {
                toast.error("Gagal menghapus item");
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
        isHolding,
    };
}
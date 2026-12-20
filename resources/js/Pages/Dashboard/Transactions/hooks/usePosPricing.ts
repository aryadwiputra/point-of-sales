import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { pricingPreview } from "@/Services/transactions";
import {
    summarizePricing,
    pricingSignature,
    buildOfflinePricingPreview,
} from "../posMath";

export default function usePosPricing({
    carts,
    cartsTotal,
    selectedCustomer,
    initialPricingPreview,
    offline = false,
    offlineItems = [],
}) {
    const { t } = useTranslation();
    const [activePricingPreview, setActivePricingPreview] = useState(initialPricingPreview);
    const [isLoadingPricing, setIsLoadingPricing] = useState(false);
    const [discountInput, setDiscountInput] = useState("");
    const [redeemPointsInput, setRedeemPointsInput] = useState("");
    const [shippingInput, setShippingInput] = useState("");
    const [selectedVoucherId, setSelectedVoucherId] = useState("");

    const pricingItemsByCartId = useMemo(() => {
        const items = activePricingPreview?.items || [];

        return items.reduce((accumulator, item) => {
            accumulator[item.cart_id] = item;

            return accumulator;
        }, {});
    }, [activePricingPreview]);

    useEffect(() => {
        setActivePricingPreview(initialPricingPreview);
    }, [initialPricingPreview]);

    const discount = useMemo(
        () => Math.max(0, Number(discountInput) || 0),
        [discountInput]
    );
    const shipping = useMemo(
        () => Math.max(0, Number(shippingInput) || 0),
        [shippingInput]
    );
    const {
        baseSubtotal,
        promoDiscount,
        voucherDiscount,
        loyaltyDiscount,
        taxTotal,
        payable,
    } = useMemo(
        () => summarizePricing(activePricingPreview, cartsTotal),
        [activePricingPreview, cartsTotal]
    );
    const pricingDependency = useMemo(
        () => pricingSignature(carts),
        [carts]
    );

    useEffect(() => {
        // Offline: no promo/voucher engine — price the local cart from its
        // own unit prices so the POS summary keeps working.
        if (offline) {
            setActivePricingPreview(buildOfflinePricingPreview(offlineItems));
            setIsLoadingPricing(false);

            return;
        }

        if (carts.length === 0) {
            setActivePricingPreview({
                items: [],
                summary: {
                    base_subtotal: 0,
                    promo_discount_total: 0,
                    subtotal_after_promo: 0,
                    voucher_discount_total: 0,
                    loyalty_discount_total: 0,
                    manual_discount_total: 0,
                    shipping_cost: 0,
                    tax_total: 0,
                    grand_total: 0,
                },
            });

            return;
        }

        let cancelled = false;
        setIsLoadingPricing(true);

        pricingPreview({
            customer_id: selectedCustomer?.id ?? null,
            discount,
            shipping_cost: shipping,
            redeem_points: Number(redeemPointsInput || 0),
            customer_voucher_id: selectedVoucherId || null,
        })
            .then((response) => {
                if (!cancelled) {
                    setActivePricingPreview(response.data?.data ?? initialPricingPreview);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    toast.error(t("transactions.promoFailed"));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoadingPricing(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [
        selectedCustomer?.id,
        pricingDependency,
        carts.length,
        initialPricingPreview,
        discount,
        shipping,
        redeemPointsInput,
        selectedVoucherId,
        offline,
        offlineItems,
        t,
    ]);

    useEffect(() => {
        if (!selectedCustomer?.is_loyalty_member) {
            setRedeemPointsInput("");
            setSelectedVoucherId("");
        }
    }, [selectedCustomer?.id, selectedCustomer?.is_loyalty_member]);

    useEffect(() => {
        const eligibleVoucherIds = new Set(
            (activePricingPreview?.eligible_vouchers || []).map((voucher) =>
                String(voucher.id)
            )
        );

        if (selectedVoucherId && !eligibleVoucherIds.has(selectedVoucherId)) {
            setSelectedVoucherId("");
        }
    }, [activePricingPreview?.eligible_vouchers, selectedVoucherId]);

    return {
        activePricingPreview,
        setActivePricingPreview,
        isLoadingPricing,
        discountInput,
        setDiscountInput,
        redeemPointsInput,
        setRedeemPointsInput,
        shippingInput,
        setShippingInput,
        selectedVoucherId,
        setSelectedVoucherId,
        discount,
        shipping,
        pricingItemsByCartId,
        baseSubtotal,
        promoDiscount,
        voucherDiscount,
        loyaltyDiscount,
        taxTotal,
        payable,
    };
}
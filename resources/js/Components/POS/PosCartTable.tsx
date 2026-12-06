import CartItem from "@/Components/POS/CartItem";
import { HoldButton } from "@/Components/POS/HeldTransactions";
import { useTranslation } from "react-i18next";
import { IconShoppingCart } from "@tabler/icons-react";

export default function PosCartTable({
    carts,
    cartCount,
    pricingItemsByCartId,
    onEditModifiers,
    onUpdateQty,
    onRemoveFromCart,
    onHold,
    isHolding,
}) {
    const { t } = useTranslation();
    return (
        <>
            {carts.length > 0 && (
                <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                    <HoldButton
                        hasItems={carts.length > 0}
                        onHold={onHold}
                        isHolding={isHolding}
                    />
                </div>
            )}

            <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <IconShoppingCart size={16} />
                        {t("transactions.cart")}
                    </h3>
                    {carts.length > 0 && (
                        <span className="px-2.5 py-0.5 text-xs font-bold bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300 rounded-full whitespace-nowrap">
                            {t("transactions.itemCount", { count: cartCount })}
                        </span>
                    )}
                </div>

                {carts.length > 0 ? (
                    <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                        {carts.map((item) => (
                            <CartItem
                                key={item.id}
                                item={item}
                                pricingItem={pricingItemsByCartId[item.id]}
                                onEditModifiers={onEditModifiers}
                                onUpdateQty={onUpdateQty}
                                onRemoveFromCart={onRemoveFromCart}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="py-6 text-center">
                        <IconShoppingCart
                            size={32}
                            className="mx-auto text-slate-300 dark:text-slate-600 mb-2"
                        />
                        <p className="text-sm text-slate-400">
                            {t("transactions.cartEmpty")}
                        </p>
                    </div>
                )}
            </div>
        </>
    );
}
import Button, { IconButton } from "@/Components/UI/Button";
import { useTranslation } from "react-i18next";
import { getProductImageUrl } from "@/Utils/imageUrl";
import { formatCurrency } from "@/Utils/format";
import { IconShoppingCart, IconTrash } from "@tabler/icons-react";

type CartItemProps = {
    item: {
        id: number;
        qty: number;
        price?: number;
        note?: string;
        product?: { id: number; title: string; image?: string | null; sell_price?: number } | null;
        modifiers?: { id?: number; name: string; group_name?: string; price_delta?: number }[];
    };
    pricingItem?: { line_total?: number; effective_unit_price?: number; base_unit_price?: number; pricing_rule?: { name: string } } | null;
    onEditModifiers: (item: CartItemProps["item"]) => void;
    onUpdateQty: (id: number, qty: number) => void;
    onRemoveFromCart: (id: number) => void;
};

export default function CartItem({ item, pricingItem, onEditModifiers, onUpdateQty, onRemoveFromCart }: CartItemProps) {
    const { t } = useTranslation();
    const effectiveLineTotal = Number(pricingItem?.line_total ?? item.price ?? 0);
    const effectiveUnitPrice = Number(pricingItem?.effective_unit_price ?? item.product?.sell_price ?? 0);
    const baseUnitPrice = Number(pricingItem?.base_unit_price ?? item.product?.sell_price ?? 0);
    const pricingRule = pricingItem?.pricing_rule;

    return (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 group">
            <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-700 overflow-hidden flex-shrink-0">
                {item.product?.image ? (
                    <img
                        src={getProductImageUrl(item.product.image)}
                        alt={item.product.title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <IconShoppingCart size={14} className="text-slate-400" />
                    </div>
                )}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                    {item.product?.title || t("transactions.product")}
                </p>
                {(item.modifiers || []).map((modifier, index) => (
                    <p
                        key={`${modifier.id ?? modifier.name}-${index}`}
                        className="text-[10px] text-slate-500 dark:text-slate-400"
                    >
                        + {modifier.group_name ? `${modifier.group_name}: ` : ""}
                        {modifier.name}
                        {Number(modifier.price_delta) !== 0
                            ? ` (${Number(modifier.price_delta) > 0 ? "+" : "-"}${formatCurrency(Math.abs(Number(modifier.price_delta)))})`
                            : ""}
                    </p>
                ))}
                {item.note && (
                    <p className="text-[10px] italic text-slate-500 dark:text-slate-400">
                        {t("common.labels.note")}: {item.note}
                    </p>
                )}
                {(item.modifiers || []).length > 0 && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onEditModifiers(item)}
                        className="!h-auto !px-0 text-[10px] font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                    >
                        {t("transactions.editModifiers")}
                    </Button>
                )}
                <div className="text-xs text-slate-500">
                    {pricingRule && effectiveUnitPrice < baseUnitPrice && (
                        <p className="line-through text-slate-400">
                            {formatCurrency(baseUnitPrice)} × {item.qty}
                        </p>
                    )}
                    <p>
                        {formatCurrency(effectiveUnitPrice)} × {item.qty}
                    </p>
                    {pricingRule && (
                        <p className="mt-0.5 text-[11px] font-medium text-danger-500">
                            {pricingRule.name}
                        </p>
                    )}
                </div>
            </div>
            <div className="flex items-center gap-1">
                <IconButton
                    label={t("transactions.decreaseQty")}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onUpdateQty(item.id, Math.max(1, item.qty - 1))}
                    disabled={item.qty <= 1}
                    className="!h-6 !w-6 !rounded bg-slate-200 text-slate-600 hover:!bg-slate-300 dark:bg-slate-700 dark:text-slate-300 disabled:opacity-50 text-xs"
                >
                    -
                </IconButton>
                <span className="w-6 text-center text-xs font-medium">
                    {item.qty}
                </span>
                <IconButton
                    label={t("transactions.addItem")}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onUpdateQty(item.id, item.qty + 1)}
                    className="!h-6 !w-6 !rounded bg-slate-200 text-slate-600 hover:!bg-slate-300 dark:bg-slate-700 dark:text-slate-300 text-xs"
                >
                    +
                </IconButton>
                <IconButton
                    label={t("transactions.removeItem")}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveFromCart(item.id)}
                    className="!h-6 !w-6 !rounded ml-1 text-slate-400 hover:!text-danger-500 hover:!bg-danger-50 dark:hover:!bg-danger-950/50"
                >
                    <IconTrash size={12} />
                </IconButton>
            </div>
            <p className="text-xs font-semibold text-primary-600 dark:text-primary-400 w-16 text-right">
                {formatCurrency(effectiveLineTotal)}
            </p>
        </div>
    );
}
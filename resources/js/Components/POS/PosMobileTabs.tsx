import Button from "@/Components/UI/Button";
import { useTranslation } from "react-i18next";
import { IconShoppingCart, IconReceipt } from "@tabler/icons-react";

export default function PosMobileTabs({
    mobileView,
    setMobileView,
    cartCount,
}) {
    const { t } = useTranslation();
    return (
        <div className="pos-mobile-tabs lg:hidden flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Button
                type="button"
                variant="ghost"
                onClick={() => setMobileView("products")}
                className={`flex-1 !h-auto !rounded-none py-3 text-sm font-medium transition-colors ${
                    mobileView === "products"
                        ? "text-primary-600 border-b-2 border-primary-500"
                        : "text-slate-500"
                }`}
            >
                <IconShoppingCart size={18} />
                <span>{t("transactions.product")}</span>
            </Button>
            <Button
                type="button"
                variant="ghost"
                onClick={() => setMobileView("cart")}
                className={`flex-1 !h-auto !rounded-none py-3 text-sm font-medium transition-colors relative ${
                    mobileView === "cart"
                        ? "text-primary-600 border-b-2 border-primary-500"
                        : "text-slate-500"
                }`}
            >
                <IconReceipt size={18} />
                <span className="relative inline-flex items-center gap-1">
                    {t("transactions.cart")}
                    {cartCount > 0 && (
                        <span className="inline-flex items-center justify-center px-1.5 min-w-[20px] h-5 text-[11px] font-bold bg-primary-500 text-white rounded-full">
                            {cartCount}
                        </span>
                    )}
                </span>
            </Button>
        </div>
    );
}
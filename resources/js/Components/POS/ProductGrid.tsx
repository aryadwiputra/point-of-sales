import React from "react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { IconPlus, IconShoppingBag } from "@tabler/icons-react";
import type { ProductEntity, NamedEntity } from "@/Types";
import Button from "@/Components/UI/Button";
import Input from "@/Components/UI/Input";
import CameraBarcodeScanner from "./CameraBarcodeScanner";
import { getProductImageUrl } from "@/Utils/imageUrl";
import { formatCurrency } from "@/Utils/format";

// Single Product Card
function ProductCard({ product, onAddToCart, onSelectModifiers, isAdding }) {
    const { t } = useTranslation();
    const tracksStock = product.track_stock !== false;
    const hasStock = !tracksStock || Number(product.stock) > 0;
    const lowStock = tracksStock && Number(product.stock) > 0 && Number(product.stock) <= 5;
    const promoBadge = product.pricing_badge;
    const promoPrice = Number(promoBadge?.promo_price || 0);
    const basePrice = Number(promoBadge?.base_price || product.sell_price || 0);
    const showPromo = promoBadge && promoPrice > 0 && promoPrice < basePrice;
    const showBadge = Boolean(promoBadge?.label);
    const multiUnits = (product.units || []).filter(
        (u) => !u.is_base
    );
    const [selectedUnitId, setSelectedUnitId] = React.useState(null);
    const selectedUnit =
        multiUnits.find((u) => u.unit_id === selectedUnitId) || null;
    const displayPrice = selectedUnit
        ? selectedUnit.sell_price
        : showPromo
          ? promoPrice
          : product.sell_price;

    const canAdd = hasStock && !isAdding;

    const handleAdd = () => {
        if (!canAdd) return;
        if (product.has_modifiers && onSelectModifiers) {
            onSelectModifiers(product, selectedUnit);
            return;
        }
        onAddToCart(product, selectedUnit);
    };

    return (
        <div
            role="button"
            tabIndex={canAdd ? 0 : -1}
            aria-disabled={!canAdd}
            aria-label={t("transactions.addToCartAria", { title: product.title })}
            onClick={handleAdd}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleAdd();
                }
            }}
            className={`
                pos-product-card group relative flex flex-col bg-white dark:bg-slate-900 text-left
                rounded-xl border border-slate-200 dark:border-slate-800
                overflow-hidden transition-all duration-200
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2
                ${
                    hasStock
                        ? "cursor-pointer hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98]"
                        : "opacity-60 cursor-not-allowed"
                }
            `}
        >
            {/* Product Image — satu kartu, satu aksi tambah */}
            <div className="pos-product-image relative aspect-square w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img
                    src={getProductImageUrl(product.image)}
                    alt={product.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                    onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/images/product-placeholder.svg";
                    }}
                />

                <span className="pos-product-add hidden" aria-hidden="true"><IconPlus size={16} /></span>

                {/* Stock Badge */}
                {lowStock && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 text-xs font-medium bg-warning-100 text-warning-700 dark:bg-warning-900/50 dark:text-warning-400 rounded-full">
                        {t("transactions.stockRemaining", { stock: product.stock })}
                    </span>
                )}

                {showBadge && (
                    <span className="absolute left-2 top-2 max-w-[70%] truncate rounded-full bg-danger-500 px-2 py-0.5 text-[11px] font-semibold text-white shadow-lg">
                        {promoBadge.label}
                    </span>
                )}

                {/* Out of Stock Overlay */}
                {!hasStock && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                        <span className="px-3 py-1 bg-danger-500 text-white text-xs font-semibold rounded-full">
                            {t("transactions.outOfStock")}
                        </span>
                    </div>
                )}

                {/* Hover Add Indicator (centered on image) */}
                {hasStock && (
                    <div className="absolute inset-0 bg-primary-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex items-center justify-center">
                        <div className="bg-primary-500 text-white px-4 py-2 rounded-full text-sm font-semibold shadow-lg">
                            {t("transactions.addToCartShort")}
                        </div>
                    </div>
                )}
            </div>

            {/* Product Info */}
            <div className="flex-1 p-3 flex flex-col justify-between min-h-[80px]">
                <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200 line-clamp-2 leading-tight">
                    {product.title}
                </h3>
                <div className="mt-2">
                    {showPromo && !selectedUnit && (
                        <p className="text-xs text-slate-400 line-through">
                            {formatCurrency(basePrice)}
                        </p>
                    )}
                    <p className="text-base font-bold text-primary-600 dark:text-primary-400">
                        {formatCurrency(displayPrice)}
                        {selectedUnit && (
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {" "}/{selectedUnit.code}
                            </span>
                        )}
                    </p>
                    {showBadge && !showPromo && !selectedUnit && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{t("transactions.promoAvailable")}</p>
                    )}
                    {multiUnits.length > 0 && (
                        <div
                            className="mt-1.5 flex flex-wrap gap-1"
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => event.stopPropagation()}
                        >
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setSelectedUnitId(null)}
                                className={`!h-auto px-1.5 py-0.5 text-[10px] ${
                                    selectedUnit === null
                                        ? "border-primary-500 bg-primary-500 text-white"
                                        : "text-slate-500 dark:text-slate-400"
                                }`}
                            >{t("transactions.basePrice")}</Button>
                            {multiUnits.map((u) => (
                                <Button
                                    key={u.unit_id}
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setSelectedUnitId(u.unit_id)}
                                    className={`!h-auto px-1.5 py-0.5 text-[10px] ${
                                        selectedUnitId === u.unit_id
                                            ? "border-primary-500 bg-primary-500 text-white"
                                            : "text-slate-500 dark:text-slate-400"
                                    }`}
                                >
                                    {u.code}
                                </Button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

        </div>
    );
}

// Category Tab Button
function CategoryTab({ category, isActive, onClick }) {
    return (
        <Button
            variant={isActive ? "primary" : "secondary"}
            aria-pressed={isActive}
            onClick={onClick}
            className={`min-h-11 whitespace-nowrap rounded-xl ${
                isActive
                    ? "shadow-md shadow-primary-500/30"
                    : "dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
            }`}
        >
            {category.name}
        </Button>
    );
}

// Search Input
function SearchInput({
    value,
    onChange,
    onSearch,
    isSearching,
    placeholder,
    label,
    inputRef,
}) {
    const { t } = useTranslation();
    return (
        <div className="relative">
            <Input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onSearch?.()}
                aria-label={label ?? t("transactions.searchProductLabel")}
                placeholder={
                    placeholder ||
                    t("transactions.searchProductFocusHint")
                }
                className="w-full h-12 pl-4 pr-12 rounded-xl border border-slate-200 dark:border-slate-700
                    bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200
                    placeholder-slate-400 dark:placeholder-slate-500
                    focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 dark:focus:border-primary-500
                    transition-all text-base"
                disabled={isSearching}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {isSearching ? (
                    <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                    <IconShoppingBag size={20} className="text-slate-400" />
                )}
            </div>
        </div>
    );
}

// Main ProductGrid Component
type ProductGridProps = {
    products?: ProductEntity[];
    categories?: NamedEntity[];
    selectedCategory: number | string | null;
    onCategoryChange: (categoryId: number | string | null) => void;
    searchQuery: string;
    onSearchChange: (event: { target: { value: string } }) => void;
    onSearch?: () => void;
    isSearching?: boolean;
    onAddToCart: (product: ProductEntity, unit?: unknown, extras?: unknown) => Promise<void> | void;
    onSelectModifiers: (product: ProductEntity, unit?: unknown) => void;
    addingProductId: number | null;
    searchInputRef?: RefObject<HTMLInputElement | null>;
    onScan?: (barcode: string) => void;
};

export default function ProductGrid({
    products = [],
    categories = [],
    selectedCategory,
    onCategoryChange,
    searchQuery,
    onSearchChange,
    onSearch,
    isSearching,
    onAddToCart,
    onSelectModifiers,
    addingProductId,
    searchInputRef,
    onScan,
}: ProductGridProps) {
    const { t } = useTranslation();
    const normalizedSelectedCategory =
        selectedCategory === null ? null : Number(selectedCategory);

    // Filter products by category and search
    const filteredProducts = products.filter((product) => {
        const matchesCategory =
            normalizedSelectedCategory === null ||
            Number(product.category_id) === normalizedSelectedCategory;
        const matchesSearch =
            !searchQuery ||
            product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.barcode?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    return (
        <div className="h-full flex flex-col">
            <div className="pos-catalog-intro hidden">
                <h2>{t("transactions.selectProductsTitle")}</h2>
                <p>{t("transactions.selectProductsHint")}</p>
            </div>
            {/* Search Bar */}
            <div
                data-tour="pos-search"
                className="pos-searchbar p-4 border-b border-slate-200 dark:border-slate-800"
            >
                <div className="flex items-center gap-2">
                    <div className="flex-1">
                        <SearchInput
                            value={searchQuery}
                            onChange={onSearchChange}
                            onSearch={onSearch}
                            isSearching={isSearching}
                            label={t("transactions.searchProductLabel")}
                            placeholder={t("transactions.searchProductFocusHint")}
                            inputRef={searchInputRef}
                        />
                    </div>
                    {onScan && <CameraBarcodeScanner onScan={onScan} />}
                </div>
            </div>

            {/* Category Tabs */}
            <div className="pos-categories px-4 py-3 border-b border-slate-200 dark:border-slate-800 overflow-x-auto scrollbar-hide">
                <div className="flex gap-2">
                    <CategoryTab
                        category={{ id: null, name: t("common.labels.all") }}
                        isActive={normalizedSelectedCategory === null}
                        onClick={() => onCategoryChange(null)}
                    />
                    {categories.map((category) => (
                        <CategoryTab
                            key={category.id}
                            category={category}
                            isActive={
                                normalizedSelectedCategory ===
                                Number(category.id)
                            }
                            onClick={() => onCategoryChange(Number(category.id))}
                        />
                    ))}
                </div>
            </div>

            {/* Products Grid */}
            <div className="pos-products flex-1 overflow-y-auto p-4 scrollbar-thin">
                {filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                        {filteredProducts.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onAddToCart={onAddToCart}
                                onSelectModifiers={onSelectModifiers}
                                isAdding={addingProductId === product.id}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-600">
                        <IconShoppingBag
                            size={48}
                            strokeWidth={1.5}
                            className="mb-3"
                        />
                        <p className="text-sm">
                            {searchQuery
                                ? t("transactions.productNotFound")
                                : t("transactions.noProducts")}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

// Export sub-components
ProductGrid.Card = ProductCard;
ProductGrid.CategoryTab = CategoryTab;
ProductGrid.SearchInput = SearchInput;

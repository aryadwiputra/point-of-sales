import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Head, usePage } from "@inertiajs/react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import POSLayout from "@/Layouts/POSLayout";
import ProductGrid from "@/Components/POS/ProductGrid";
import ModifierModal from "@/Components/POS/ModifierModal";
import CustomerSelect from "@/Components/POS/CustomerSelect";
import NumpadModal from "@/Components/POS/NumpadModal";
import TableSelector from "@/Components/POS/TableSelector";
import HeldTransactions from "@/Components/POS/HeldTransactions";
import PosShiftGate from "@/Components/POS/PosShiftGate";
import PosMobileTabs from "@/Components/POS/PosMobileTabs";
import PosCartTable from "@/Components/POS/PosCartTable";
import OfflineQueuePanel from "@/Components/POS/OfflineQueuePanel";
import PosPaymentSection from "@/Components/POS/PosPaymentSection";
import PosSummary from "@/Components/POS/PosSummary";
import PosShortcutModal from "@/Components/POS/PosShortcutModal";
import usePosCart from "./hooks/usePosCart";
import usePosPricing from "./hooks/usePosPricing";
import useOfflineSync from "./hooks/useOfflineSync";
import useOfflineCartFlow from "./hooks/useOfflineCartFlow";
import usePosCheckout from "./hooks/usePosCheckout";
import usePosShortcuts from "./hooks/usePosShortcuts";
import { useOnlineStatus } from "@/Context/OnlineStatusContext";
import {
    refreshMasterData,
    isMasterDataCached,
    cacheRegions,
    isRegionsCached,
} from "@/Utils/offlineDb";
import { get } from "@/Services/http";
import { useAuthorization } from "@/Utils/authorization";
import { countCartItems } from "./posMath";

export default function Index({
    carts = [],
    carts_total = 0,
    heldCarts = [],
    customers = [],
    products = [],
    categories = [],
    initialPricingPreview = { items: [], summary: {} },
    paymentGateways = [],
    defaultPaymentGateway = "cash",
    bankAccounts = [],
    warehouses = [],
    loyaltyTierOptions = [],
    dineTables = [],
    dineSessions = [],
    offlineMasterData = { members: [], suppliers: [] },
}) {
    const { t } = useTranslation();
    const {
        auth,
        errors,
        flash,
        activeCashierShift,
        courierSettings,
    } = usePage<{ courierSettings: { name: string | null; defaultFee: number } }>().props;
    // activeCashierShift carries a nested warehouse object (SharedProps
    // summarizeForDisplay), not a flat warehouse_id column.
    const offlineScopeKey = `${auth?.user?.id ?? "guest"}:${activeCashierShift?.warehouse?.id ?? "none"}`;
    const { can } = useAuthorization();
    const canOpenShift = can("cashier-shifts-open");

    // Phase B: master data is cached locally so the POS keeps working offline.
    // The cache is seeded when online and refreshed on a daily TTL; the region
    // tree (too heavy for every Inertia payload) is fetched once.
    const isOnline = useOnlineStatus();

    useEffect(() => {
        if (!isOnline) return;

        let cancelled = false;

        (async () => {
            try {
                const [masterFresh, regionsFresh] = await Promise.all([
                    isMasterDataCached(),
                    isRegionsCached(),
                ]);

                if (cancelled) return;

                if (!masterFresh) {
                    await refreshMasterData({
                        products,
                        customers,
                        categories,
                        members: offlineMasterData.members ?? [],
                        suppliers: offlineMasterData.suppliers ?? [],
                    });
                }

                if (!regionsFresh) {
                    const response = await get(route("regions.all"));

                    if (!cancelled) {
                        await cacheRegions(response.data ?? []);
                    }
                }
            } catch {
                // Offline seeding is best-effort; the POS still works without it.
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [isOnline, products, customers, categories, offlineMasterData]);

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [isSearching] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [mobileView, setMobileView] = useState("products");
    const [numpadOpen, setNumpadOpen] = useState(false);
    const [showShortcuts, setShowShortcuts] = useState(false);

    const normalizedSelectedCategory =
        selectedCategory === null ? null : Number(selectedCategory);

    const searchInputRef = useRef(null);

    const {
        queueSummary,
        queueRecords,
        refreshPendingCount,
        flushPendingTransactions,
        retryRecord,
        discardRecord,
        resolveRecord,
    } = useOfflineSync(offlineScopeKey);

    // Phase B: while offline the local cart replaces the server cart. Both
    // flows are always mounted (so a reconnect keeps state); each gates its
    // handlers and barcode scanner on connectivity, and the effective cart is
    // chosen by the same switch so the POS renders exactly one of them.
    const offlineCart = useOfflineCartFlow({ products, enabled: !isOnline });

    const serverCart = usePosCart({ products, carts, offline: !isOnline });

    // The cart the POS acts on right now: server cart while online, local
    // offline cart while offline. Both flows stay mounted so reconnecting
    // keeps their state.
    const activeCartItems = isOnline ? carts : offlineCart.cart;

    // One handler set for the POS: server cart while online, local cart
    // offline. Both hooks expose the same surface, so the JSX below never
    // needs to know which one is live.
    const activeCart = isOnline ? serverCart : offlineCart;

    const {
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
    } = activeCart;

    const pricing = usePosPricing({
        carts: activeCartItems,
        cartsTotal: carts_total,
        selectedCustomer,
        initialPricingPreview,
        offline: !isOnline,
        offlineItems: activeCartItems,
    });

    const checkout = usePosCheckout({
        carts: activeCartItems,
        selectedCustomer,
        setSelectedCustomer,
        payable: pricing.payable,
        discount: pricing.discount,
        setDiscountInput: pricing.setDiscountInput,
        redeemPointsInput: pricing.redeemPointsInput,
        setRedeemPointsInput: pricing.setRedeemPointsInput,
        shipping: pricing.shipping,
        setShippingInput: pricing.setShippingInput,
        selectedVoucherId: pricing.selectedVoucherId,
        setSelectedVoucherId: pricing.setSelectedVoucherId,
        defaultPaymentGateway,
        paymentGateways,
        offlineScopeKey,
        refreshPendingCount,
        initialPricingPreview,
        setActivePricingPreview: pricing.setActivePricingPreview,
        onOfflineCartQueued: offlineCart.clearCart,
        defaultCourier: courierSettings?.name ?? "",
        defaultShippingFee: courierSettings?.defaultFee ?? 0,
    });

    usePosShortcuts({
        searchInputRef,
        carts: activeCartItems,
        selectedCustomer,
        mobileView,
        setMobileView,
        showShortcuts,
        setShowShortcuts,
        setNumpadOpen,
        setSearchQuery,
        handleSubmitTransaction: checkout.handleSubmitTransaction,
    });

    const { setCashInput } = checkout;

    const handleNumpadConfirm = useCallback((value) => {
        setCashInput(String(value));
    }, [setCashInput]);

    useEffect(() => {
        if (flash?.error) toast.error(flash.error);
        if (flash?.success) toast.success(flash.success);
    }, [flash]);

    const cartCount = useMemo(
        () => countCartItems(activeCartItems),
        [activeCartItems]
    );

    const allProducts = useMemo(() => {
        return products.filter((product) => {
            const matchesCategory =
                normalizedSelectedCategory === null ||
                Number(product.category_id) === normalizedSelectedCategory;
            const matchesSearch =
                !searchQuery ||
                product.title
                    .toLowerCase()
                    .includes(searchQuery.toLowerCase()) ||
                product.barcode
                    ?.toLowerCase()
                    .includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [products, normalizedSelectedCategory, searchQuery]);

    if (!activeCashierShift) {
        return (
            <PosShiftGate
                warehouses={warehouses}
                errors={errors}
                canOpenShift={canOpenShift}
            />
        );
    }

    return (
        <>
            <Head title={t("transactions.title")} />

            <div className="pos-workspace h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
                <PosMobileTabs
                    mobileView={mobileView}
                    setMobileView={setMobileView}
                    cartCount={cartCount}
                />

                <div
                    data-tour="pos-products"
                    className={`pos-catalog flex-1 bg-slate-100 dark:bg-slate-950 overflow-hidden ${
                        mobileView !== "products"
                            ? "hidden lg:flex lg:flex-col"
                            : "flex flex-col"
                    }`}
                >
                    <ProductGrid
                        products={allProducts}
                        categories={categories}
                        selectedCategory={selectedCategory}
                        onCategoryChange={(categoryId) =>
                            setSelectedCategory(
                                categoryId === null ? null : Number(categoryId)
                            )
                        }
                        searchQuery={searchQuery}
                        onSearchChange={(e) => setSearchQuery(e.target.value)}
                        isSearching={isSearching}
                        onAddToCart={handleAddToCart}
                        onSelectModifiers={handleSelectModifiers}
                        addingProductId={addingProductId}
                        searchInputRef={searchInputRef}
                        onScan={handleBarcodeScan}
                    />
                </div>

                <div
                    className={`pos-order w-full min-w-0 lg:w-[420px] xl:w-[480px] flex flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 min-h-0 overflow-hidden ${
                        mobileView !== "cart" ? "hidden lg:flex" : "flex"
                    }`}
                    style={{ height: "calc(100vh - 4rem)" }}
                >
                    <div className="pos-order-intro hidden">
                        <h2>{t("transactions.currentOrder")}</h2>
                        <p>{t("transactions.currentOrderHint")}</p>
                    </div>
                    {dineTables.length > 0 && (
                        <div className="border-b border-slate-200 dark:border-slate-800 flex-shrink-0 p-3">
                            <TableSelector
                                tables={dineTables}
                                sessions={dineSessions}
                                selectedTable={checkout.selectedDineTable}
                                selectedBillId={checkout.selectedDineBillId}
                                onSelectTable={(table) => {
                                    checkout.setSelectedDineTable(table);
                                    const session = table
                                        ? (dineSessions ?? []).find((candidate) => candidate.dine_table_id === table.id)
                                        : null;
                                    checkout.setSelectedDineBillId(
                                        (session?.bills ?? []).find((bill) => bill.status === "open")?.id ?? null
                                    );
                                }}
                                onSelectBill={checkout.setSelectedDineBillId}
                                onClear={() => {
                                    checkout.setSelectedDineTable(null);
                                    checkout.setSelectedDineBillId(null);
                                }}
                            />
                        </div>
                    )}

                    <div
                        data-tour="pos-customer"
                        className="min-w-0 p-3 border-b border-slate-200 dark:border-slate-800 flex-shrink-0"
                    >
                        <CustomerSelect
                            customers={customers}
                            selected={selectedCustomer}
                            onSelect={setSelectedCustomer}
                            placeholder={t("transactions.customerPlaceholder")}
                            error={errors?.customer_id}
                            label={t("transactions.customer")}
                            tierOptions={loyaltyTierOptions}
                        />
                    </div>

                    {heldCarts.length > 0 && (
                        <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                            <HeldTransactions
                                heldCarts={heldCarts}
                                hasActiveCart={activeCartItems.length > 0}
                            />
                        </div>
                    )}

                    <div data-tour="pos-cart" className="flex-1 overflow-y-auto min-h-0">
                        <OfflineQueuePanel
                            queueSummary={queueSummary}
                            queueRecords={queueRecords}
                            products={products}
                            onRetry={retryRecord}
                            onDiscard={discardRecord}
                            onResolve={resolveRecord}
                            onFlush={flushPendingTransactions}
                        />

                        <PosCartTable
                            carts={activeCartItems}
                            cartCount={cartCount}
                            pricingItemsByCartId={pricing.pricingItemsByCartId}
                            onEditModifiers={handleEditModifiers}
                            onUpdateQty={handleUpdateQty}
                            onRemoveFromCart={handleRemoveFromCart}
                            onHold={handleHoldCart}
                            isHolding={isHolding}
                        />

                        <PosPaymentSection
                            checkout={checkout}
                            pricing={pricing}
                            selectedCustomer={selectedCustomer}
                            bankAccounts={bankAccounts}
                            hidden={Boolean(checkout.selectedDineTable)}
                        />
                    </div>

                    <PosSummary
                        checkout={checkout}
                        pricing={pricing}
                        carts={activeCartItems}
                        selectedCustomer={selectedCustomer}
                        isLoadingPricing={pricing.isLoadingPricing}
                    />
                </div>
            </div>

            <NumpadModal
                isOpen={numpadOpen}
                onClose={() => setNumpadOpen(false)}
                onConfirm={handleNumpadConfirm}
                title={t("transactions.numpad")}
                initialValue={Number(checkout.cashInput) || 0}
                isCurrency={true}
            />

            <ModifierModal
                show={Boolean(modifierTarget)}
                product={modifierTarget?.product}
                unit={modifierTarget?.unit}
                initialModifierIds={modifierTarget?.modifierIds}
                initialNote={modifierTarget?.note}
                onClose={() => setModifierTarget(null)}
                onConfirm={handleConfirmModifiers}
            />

            <PosShortcutModal
                open={showShortcuts}
                onClose={() => setShowShortcuts(false)}
            />
        </>
    );
}

Index.layout = (page) => <POSLayout children={page} />;
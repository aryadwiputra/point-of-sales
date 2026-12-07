import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Card from "@/Components/UI/Card";
import Checkbox from "@/Components/UI/Checkbox";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Input from "@/Components/UI/Input";
import SearchInput from "@/Components/UI/SearchInput";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import EmptyState from "@/Components/UI/EmptyState";
import Pagination from "@/Components/App/Pagination";
import { getProductImageUrl } from "@/Utils/imageUrl";
import BarcodePrintModal from "@/Components/Barcode/BarcodePrintModal";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconLayoutGrid,
    IconList,
    IconPhoto,
    IconPackage,
    IconBarcode,
    IconPrinter,
    IconUpload,
    IconDownload,
} from "@tabler/icons-react";
import { formatCurrency } from "@/Utils/format";
import { useTranslation } from "react-i18next";

// Product Card for Grid View
function ProductCard({
    product,
    isSelected,
    onToggle,
    onDelete,
    canUpdate,
    canDelete,
}) {
    const { t } = useTranslation();
    const lowStock = product.stock > 0 && product.stock <= 5;
    const outOfStock = product.stock === 0;
    const isComposite = product.is_composite;

    return (
        <Card
            className={`group overflow-hidden hover:shadow-lg transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 ${
                isSelected
                    ? "!border-primary-500 ring-2 ring-primary-500/20"
                    : "hover:border-slate-300 dark:hover:border-slate-700"
            }`}
            bodyClassName="!p-0"
        >
            {/* Product Image */}
            <div className="relative aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden">
                {/* Checkbox */}
                <div className="absolute top-2 left-2 z-10">
                    <Checkbox
                        checked={isSelected}
                        onChange={() => onToggle(product)}
                        aria-label={t("common.a11y.selectName", { name: product.title })}
                        className="border-2 border-white bg-white/80 shadow-sm cursor-pointer"
                    />
                </div>
                {product.image ? (
                    <img
                        src={getProductImageUrl(product.image)}
                        alt={product.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <IconPhoto
                            size={48}
                            className="text-slate-300 dark:text-slate-600"
                            strokeWidth={1}
                        />
                    </div>
                )}

                {/* Stock Badge */}
                <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                    {isComposite && (
                        <span className="px-2 py-1 text-xs font-semibold bg-primary-500 text-white rounded-full">{t("products.badgeComposite")}</span>
                    )}
                    {outOfStock ? (
                        <span className="px-2 py-1 text-xs font-semibold bg-danger-500 text-white rounded-full">{t("products.status.outOfStock")}</span>
                    ) : lowStock ? (
                        <span className="px-2 py-1 text-xs font-semibold bg-warning-500 text-white rounded-full">
                            {t("products.stockLabel", { stock: product.stock })}
                        </span>
                    ) : (
                        <span className="px-2 py-1 text-xs font-medium bg-slate-900/60 text-white rounded-full">
                            {t("products.stockLabel", { stock: product.stock })}
                        </span>
                    )}
                </div>

                {/* Action Buttons Overlay */}
                {(canUpdate || canDelete) && (
                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/40 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                        {canUpdate && (
                            <Link
                                href={route("products.edit", product.id)}
                                aria-label={`Edit ${product.title}`}
                                className={buttonStyles({
                                    size: "sm",
                                    iconOnly: true,
                                    className:
                                        "bg-white text-warning-600 hover:bg-warning-50 shadow-lg",
                                })}
                            >
                                <IconPencilCog size={18} />
                            </Link>
                        )}
                        {canDelete && (
                            <IconButton
                                label={t("common.a11y.deleteName", { name: product.title })}
                                variant="secondary"
                                size="sm"
                                onClick={() => onDelete(product)}
                                className="bg-white text-danger-600 hover:bg-danger-50 shadow-lg border-0"
                            >
                                <IconTrash size={18} />
                            </IconButton>
                        )}
                    </div>
                )}
            </div>

            {/* Product Info */}
            <div className="p-3 sm:p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-400 rounded-full truncate">
                        {product.category?.name || t("products.category")}
                    </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 mb-1">
                    {product.title}
                </h3>
                {(product.barcode || product.sku) && (
                    <div className="space-y-0.5 mb-2">
                        {product.barcode && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                                Barcode: {product.barcode}
                            </p>
                        )}
                        {product.sku && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                                SKU: {product.sku}
                            </p>
                        )}
                    </div>
                )}

                {/* Price Section - Mobile Friendly */}
                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {/* Sell Price - Prominent */}
                    <p className="text-base sm:text-lg font-bold text-primary-600 dark:text-primary-400">
                        {formatCurrency(product.sell_price)}
                    </p>
                    {/* Buy Price - Subtle */}
                    <div className="flex items-center justify-between mt-1">
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            {t("products.costLabel", { cost: formatCurrency(product.buy_price) })}
                        </p>
                        {/* Profit Indicator */}
                        {product.sell_price > product.buy_price && (
                            <span className="text-xs font-medium text-success-600 dark:text-success-400">
                                +
                                {formatCurrency(
                                    product.sell_price - product.buy_price
                                )}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    );
}

export default function Index({ products }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'list'
    const [search, setSearch] = useState("");
    const [confirming, setConfirming] = useState(null);
    const [showBarcodeModal, setShowBarcodeModal] = useState(false);
    const [singleProductBarcode, setSingleProductBarcode] = useState(null);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const canCreateProducts = can("products-create");
    const canEditProducts = can("products-edit");
    const canDeleteProducts = can("products-delete");

    const submitSearch = (e) => {
        e.preventDefault();
        router.get(route("products.index"), { search });
    };

    const handleDelete = () => {
        router.delete(route("products.destroy", confirming.id));
        toast.success(t("common.messages.deletedSuccess"));
        setConfirming(null);
    };

    const handlePrintAllBarcodes = () => {
        setSingleProductBarcode(null);
        setSelectedProducts(products.data);
        setShowBarcodeModal(true);
    };

    const handlePrintSelected = () => {
        if (selectedProducts.length === 0) return;
        setSingleProductBarcode(null);
        setShowBarcodeModal(true);
    };

    const toggleProductSelection = (product) => {
        setSelectedProducts((prev) => {
            const isSelected = prev.some((p) => p.id === product.id);
            if (isSelected) {
                return prev.filter((p) => p.id !== product.id);
            } else {
                return [...prev, product];
            }
        });
    };

    const toggleSelectAll = () => {
        if (selectedProducts.length === products.data.length) {
            setSelectedProducts([]);
        } else {
            setSelectedProducts([...products.data]);
        }
    };

    const isProductSelected = (productId) =>
        selectedProducts.some((p) => p.id === productId);

    return (
        <>
            <Head title={t("products.title")} />

            {/* Header */}
            <div data-tour="products-header" className="mb-6">
                <PageHeader
                    title={t("products.title")}
                    description={t("products.registered", { count: products.total })}
                    actions={
                        <div
                            data-tour="products-actions"
                            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto"
                        >
                        <Button
                            variant="secondary"
                            onClick={handlePrintAllBarcodes}
                            className="w-full sm:w-auto"
                        >
                            <IconBarcode size={18} />{t("products.actions.printAllBarcode")}</Button>
                        {canCreateProducts && (
                            <>
                                <a
                                    href={route("export.products")}
                                    className={buttonStyles({
                                        variant: "secondary",
                                        className: "w-full sm:w-auto",
                                    })}
                                >
                                    <IconDownload size={18} />{t("common.buttons.export")}</a>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() =>
                                        document
                                            .getElementById(
                                                "import-products-input"
                                            )
                                            ?.click()
                                    }
                                    className="w-full sm:w-auto"
                                >
                                    <IconUpload size={18} />{t("common.buttons.import")}</Button>
                                <Input
                                    id="import-products-input"
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="hidden"
                                    aria-label={t("products.importTitle")}
                                    onChange={function (e) {
                                        const file =
                                            e.target.files &&
                                            e.target.files[0];
                                        if (file)
                                            router.post(
                                                route("import.products"),
                                                { file }
                                            );
                                    }}
                                />
                            </>
                        )}
                        {canCreateProducts && (
                            <Link
                                href={route("products.create")}
                                className={buttonStyles({
                                    className:
                                        "shadow-lg shadow-primary-500/30 w-full sm:w-auto justify-center",
                                })}
                            >
                                <IconCirclePlus size={18} strokeWidth={1.5} />{t("products.addProduct")}</Link>
                        )}
                        </div>
                    }
                />
            </div>

            {/* Toolbar */}
            <div
                data-tour="products-search"
                className="mb-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3"
            >
                <div className="flex items-center gap-3">
                    <form onSubmit={submitSearch} className="w-full sm:w-80">
                        <SearchInput
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            label={t("products.searchLabel")}
                            placeholder={t("products.searchPlaceholder")}
                        />
                    </form>
                    {/* Select All Checkbox */}
                    <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                            checked={
                                selectedProducts.length ===
                                    products.data.length &&
                                products.data.length > 0
                            }
                            onChange={toggleSelectAll}
                            aria-label={t("products.selectAllAria")}
                        />
                        <span className="text-sm text-slate-600 dark:text-slate-400 hidden sm:inline">{t("common.buttons.selectAll")}</span>
                    </label>
                </div>
                <div data-tour="products-view" className="flex items-center gap-2">
                    {/* Show selection count and print selected button */}
                    {selectedProducts.length > 0 && (
                        <Button onClick={handlePrintSelected}>
                            <IconPrinter size={18} />
                            {t("products.selectedCount", { count: selectedProducts.length })}
                        </Button>
                    )}
                    <IconButton
                        label={t("common.view.grid")}
                        variant={viewMode === "grid" ? "secondary" : "ghost"}
                        onClick={() => setViewMode("grid")}
                    >
                        <IconLayoutGrid size={20} />
                    </IconButton>
                    <IconButton
                        label={t("common.view.list")}
                        variant={viewMode === "list" ? "secondary" : "ghost"}
                        onClick={() => setViewMode("list")}
                    >
                        <IconList size={20} />
                    </IconButton>
                </div>
            </div>

            {/* Content */}
            <div data-tour="products-list" className="contents">
                {products.data.length > 0 ? (
                    viewMode === "grid" ? (
                        /* Grid View */
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {products.data.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    isSelected={isProductSelected(product.id)}
                                    onToggle={toggleProductSelection}
                                    onDelete={setConfirming}
                                    canUpdate={canEditProducts}
                                    canDelete={canDeleteProducts}
                                />
                            ))}
                        </div>
                    ) : (
                        /* List View */
                        <Table.Card title={t("products.dataTitle")}>
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th className="w-10">{t("common.labels.no")}</Table.Th>
                                        <Table.Th>{t("products.title")}</Table.Th>
                                        <Table.Th>{t("products.category")}</Table.Th>
                                        <Table.Th>{t("products.buyPrice")}</Table.Th>
                                        <Table.Th>{t("products.sellPrice")}</Table.Th>
                                        <Table.Th>{t("products.stock")}</Table.Th>
                                        <Table.Th></Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {products.data.map((product, i) => (
                                        <Table.Tr
                                            className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                            key={product.id}
                                        >
                                            <Table.Td className="text-center">
                                                {++i +
                                                    (products.current_page -
                                                        1) *
                                                        products.per_page}
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex-shrink-0">
                                                        {product.image ? (
                                                            <img
                                                                src={getProductImageUrl(
                                                                    product.image
                                                                )}
                                                                alt={
                                                                    product.title
                                                                }
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center">
                                                                <IconPackage
                                                                    size={16}
                                                                    className="text-slate-400"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                            {product.title}
                                                        </p>
                                                        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                                                            {product.barcode && (
                                                                <p>
                                                                    Barcode:{" "}
                                                                    {
                                                                        product.barcode
                                                                    }
                                                                </p>
                                                            )}
                                                            {product.sku && (
                                                                <p>
                                                                    SKU:{" "}
                                                                    {product.sku}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <span className="px-2 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded">
                                                    {product.category?.name}
                                                </span>
                                            </Table.Td>
                                            <Table.Td>
                                                {formatCurrency(
                                                    product.buy_price
                                                )}
                                            </Table.Td>
                                            <Table.Td className="font-semibold text-primary-600 dark:text-primary-400">
                                                {formatCurrency(
                                                    product.sell_price
                                                )}
                                            </Table.Td>
                                            <Table.Td>
                                                <span
                                                    className={`px-2 py-0.5 text-xs font-medium rounded ${
                                                        product.stock === 0
                                                            ? "bg-danger-100 text-danger-700 dark:bg-danger-900/50 dark:text-danger-400"
                                                            : product.stock <= 5
                                                            ? "bg-warning-100 text-warning-700 dark:bg-warning-900/50 dark:text-warning-400"
                                                            : "bg-success-100 text-success-700 dark:bg-success-900/50 dark:text-success-400"
                                                    }`}
                                                >
                                                    {product.stock}
                                                </span>
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="flex gap-2">
                                                    {canEditProducts && (
                                                        <Link
                                                            href={route(
                                                                "products.edit",
                                                                product.id
                                                            )}
                                                            aria-label={`Edit ${product.title}`}
                                                            className={buttonStyles(
                                                                {
                                                                    size: "sm",
                                                                    iconOnly: true,
                                                                    variant:
                                                                        "secondary",
                                                                    className:
                                                                        "border-warning-200 text-warning-600 hover:bg-warning-50",
                                                                }
                                                            )}
                                                        >
                                                            <IconPencilCog
                                                                size={16}
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />
                                                        </Link>
                                                    )}
                                                    {canDeleteProducts && (
                                                        <IconButton
                                                            label={t("common.a11y.deleteName", { name: product.title })}
                                                            variant="secondary"
                                                            size="sm"
                                                            onClick={() =>
                                                                setConfirming(
                                                                    product
                                                                )
                                                            }
                                                            className="border-danger-200 text-danger-600 hover:bg-danger-50"
                                                        >
                                                            <IconTrash
                                                                size={16}
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />
                                                        </IconButton>
                                                    )}
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.Card>
                    )
                ) : (
                    /* Empty State */
                    <EmptyState
                        icon={IconDatabaseOff}
                        title={t("products.empty.title")}
                        description={t("products.empty.descriptionStart")}
                        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
                        action={
                            canCreateProducts && (
                                <Link
                                    href={route("products.create")}
                                    className={buttonStyles()}
                                >
                                    <IconCirclePlus size={18} />{t("products.addProduct")}</Link>
                            )
                        }
                    />
                )}
            </div>

            {products.last_page !== 1 && <Pagination links={products.links} />}

            {/* Barcode Print Modal */}
            <BarcodePrintModal
                isOpen={showBarcodeModal}
                onClose={() => {
                    setShowBarcodeModal(false);
                    setSingleProductBarcode(null);
                }}
                products={selectedProducts}
                singleProduct={singleProductBarcode}
            />

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t("products.deleteTitle")}
                description={t("products.deleteDescription", { name: confirming?.title })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
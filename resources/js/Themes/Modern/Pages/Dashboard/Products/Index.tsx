import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
    IconBarcode,
    IconCirclePlus,
    IconDatabaseOff,
    IconDownload,
    IconLayoutGrid,
    IconList,
    IconPackage,
    IconPencilCog,
    IconPhoto,
    IconPrinter,
    IconTrash,
    IconUpload,
} from '@tabler/icons-react';
import { useAuthorization } from '@/Utils/authorization';
import { getProductImageUrl } from '@/Utils/imageUrl';
import { formatCurrency } from '@/Utils/format';
import BarcodePrintModal from '@/Components/Barcode/BarcodePrintModal';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import Checkbox from '@/Themes/Modern/Components/UI/Checkbox';
import { Input } from '@/Themes/Modern/Components/UI/Field';
import Table from '@/Themes/Modern/Components/UI/Table';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import { cn } from '@/Components/UI/cn';

type Product = {
    id: number;
    title: string;
    image?: string | null;
    barcode?: string | null;
    sku?: string | null;
    buy_price: number;
    sell_price: number;
    stock: number;
    is_composite?: boolean;
    category?: { name?: string } | null;
};

type LinkItem = { url: string | null; label: string; active?: boolean };

type Paginator = {
    data: Product[];
    links: LinkItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
};

export default function Index({ products }: { products: Paginator }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const { url } = usePage();
    const appliedSearch = new URLSearchParams(url.split('?')[1] ?? '').get('search') ?? '';
    const importInput = useRef<HTMLInputElement | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [search, setSearch] = useState(appliedSearch);
    useEffect(() => setSearch(appliedSearch), [appliedSearch]);
    const [confirming, setConfirming] = useState<Product | null>(null);
    const [showBarcodeModal, setShowBarcodeModal] = useState(false);
    const [selectedProducts, setSelectedProducts] = useState<Product[]>([]);
    const canCreateProducts = can('products-create');
    const canEditProducts = can('products-edit');
    const canDeleteProducts = can('products-delete');

    const allSelected = products.data.length > 0 && selectedProducts.length === products.data.length;

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        router.get(route('products.index'), { search });
    };

    const handleDelete = () => {
        if (!confirming) return;

        router.delete(route('products.destroy', confirming.id), {
            onSuccess: () => toast.success(t('common.messages.deletedSuccess')),
            onError: () => toast.error(t('common.messages.errorOccurred')),
        });
        setConfirming(null);
    };

    const toggleProductSelection = (product: Product) => {
        setSelectedProducts((current) =>
            current.some((entry) => entry.id === product.id)
                ? current.filter((entry) => entry.id !== product.id)
                : [...current, product],
        );
    };

    const toggleSelectAll = () => {
        setSelectedProducts(allSelected ? [] : [...products.data]);
    };

    const openBarcodeModal = (selected: Product[]) => {
        setSelectedProducts(selected);
        setShowBarcodeModal(true);
    };

    return (
        <>
            <Head title={t('products.title')} />

            <div className="space-y-4">
                <div data-tour="products-header">
                    <PageHeader
                        title={t('products.title')}
                        description={t('products.registered', { count: products.total })}
                        actions={
                            <div data-tour="products-actions" className="flex flex-wrap items-center gap-2">
                                <Button variant="secondary" onClick={() => openBarcodeModal(products.data)}>
                                    <IconBarcode size={18} aria-hidden="true" />
                                    {t('products.actions.printPageBarcode')}
                                </Button>
                                {canCreateProducts && (
                                    <>
                                        <a
                                            href={route('export.products')}
                                            className={buttonStyles({ variant: 'secondary' })}
                                        >
                                            <IconDownload size={18} aria-hidden="true" />
                                            {t('common.buttons.export')}
                                        </a>
                                        <Button variant="secondary" onClick={() => importInput.current?.click()}>
                                            <IconUpload size={18} aria-hidden="true" />
                                            {t('common.buttons.import')}
                                        </Button>
                                        <Input
                                            ref={importInput}
                                            type="file"
                                            accept=".xlsx,.xls,.csv"
                                            className="hidden"
                                            aria-label={t('products.importTitle')}
                                            onChange={(event) => {
                                                const file = event.target.files?.[0];
                                                if (file) router.post(route('import.products'), { file });
                                                event.target.value = '';
                                            }}
                                        />
                                        <Link
                                            href={route('products.create')}
                                            className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}
                                        >
                                            <IconCirclePlus size={18} aria-hidden="true" />
                                            {t('products.addProduct')}
                                        </Link>
                                    </>
                                )}
                            </div>
                        }
                    />
                </div>

                <div
                    data-tour="products-search"
                    className="flex flex-col gap-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                    <div className="flex flex-1 flex-wrap items-center gap-3 sm:flex-nowrap">
                        <form onSubmit={submitSearch} className="flex w-full gap-2 sm:max-w-md">
                            <Input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder={t('products.searchPlaceholder')}
                                aria-label={t('products.searchLabel')}
                            />
                            <Button type="submit" variant="secondary">{t('common.buttons.search')}</Button>
                        </form>
                        <Checkbox
                            checked={allSelected}
                            onChange={toggleSelectAll}
                            label={t('common.buttons.selectAll')}
                        />
                    </div>

                    <div data-tour="products-view" className="flex items-center gap-2">
                        {selectedProducts.length > 0 && (
                            <Button size="sm" onClick={() => openBarcodeModal(selectedProducts)}>
                                <IconPrinter size={16} aria-hidden="true" />
                                {t('products.selectedCount', { count: selectedProducts.length })}
                            </Button>
                        )}
                        <IconButton
                            label={t('common.view.grid')}
                            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                            onClick={() => setViewMode('grid')}
                        >
                            <IconLayoutGrid size={18} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                            label={t('common.view.list')}
                            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                            onClick={() => setViewMode('list')}
                        >
                            <IconList size={18} aria-hidden="true" />
                        </IconButton>
                    </div>
                </div>

                <div data-tour="products-list" className="contents">
                {products.data.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] px-6 py-16 text-center">
                        <IconDatabaseOff size={36} aria-hidden="true" className="mx-auto text-[var(--m-faint)]" />
                        <h2 className="mt-3 text-base font-semibold text-[var(--m-text)]">
                            {appliedSearch ? t('products.empty.searchTitle') : t('products.empty.title')}
                        </h2>
                        <p className="mt-1 text-sm text-[var(--m-muted)]">{appliedSearch ? t('products.empty.searchDescription', { search: appliedSearch }) : t('products.empty.descriptionStart')}</p>
                        {appliedSearch ? (
                            <Link href={route('products.index')} className={buttonStyles({ variant: 'secondary', className: 'mt-4' })}>{t('common.a11y.clearSearch')}</Link>
                        ) : canCreateProducts && (
                            <Link
                                href={route('products.create')}
                                className={buttonStyles({ className: 'mt-4' })}
                            >
                                <IconCirclePlus size={18} aria-hidden="true" />
                                {t('products.addProduct')}
                            </Link>
                        )}
                    </div>
                ) : viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {products.data.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                selected={selectedProducts.some((entry) => entry.id === product.id)}
                                onToggle={() => toggleProductSelection(product)}
                                onDelete={() => setConfirming(product)}
                                canEdit={canEditProducts}
                                canDelete={canDeleteProducts}
                            />
                        ))}
                    </div>
                ) : (
                    <Card bodyClassName="p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">{t('common.labels.no')}</Table.Th>
                                    <Table.Th>{t('products.title')}</Table.Th>
                                    <Table.Th>{t('products.category')}</Table.Th>
                                    <Table.Th>{t('products.buyPrice')}</Table.Th>
                                    <Table.Th>{t('products.sellPrice')}</Table.Th>
                                    <Table.Th>{t('products.stock')}</Table.Th>
                                    <Table.Th />
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {products.data.map((product, index) => (
                                    <Table.Tr key={product.id}>
                                        <Table.Td className="text-center">
                                            {index + 1 + (products.current_page - 1) * products.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--m-surface-muted)]">
                                                    {product.image ? (
                                                        <img
                                                            src={getProductImageUrl(product.image)}
                                                            alt=""
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <IconPackage size={16} aria-hidden="true" className="text-[var(--m-faint)]" />
                                                    )}
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="block truncate text-sm font-medium text-[var(--m-text)]">
                                                        {product.title}
                                                    </span>
                                                    <span className="block truncate text-xs text-[var(--m-muted)]">
                                                        {product.barcode || product.sku || '-'}
                                                    </span>
                                                </span>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <Badge>{product.category?.name ?? '-'}</Badge>
                                        </Table.Td>
                                        <Table.Td>{formatCurrency(product.buy_price)}</Table.Td>
                                        <Table.Td className="font-semibold text-[var(--m-accent-text)]">
                                            {formatCurrency(product.sell_price)}
                                        </Table.Td>
                                        <Table.Td>
                                            <StockBadge stock={product.stock} />
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex justify-end gap-1.5">
                                                {canEditProducts && (
                                                    <Link
                                                        href={route('products.edit', product.id)}
                                                        aria-label={t('common.a11y.editName', { name: product.title })}
                                                        className={buttonStyles({ variant: 'secondary', size: 'sm', iconOnly: true })}
                                                    >
                                                        <IconPencilCog size={16} aria-hidden="true" />
                                                    </Link>
                                                )}
                                                {canDeleteProducts && (
                                                    <IconButton
                                                        label={t('common.a11y.deleteName', { name: product.title })}
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setConfirming(product)}
                                                    >
                                                        <IconTrash size={16} aria-hidden="true" />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Card>
                )}
                </div>

                <Pagination links={products.links} perPage={products.per_page} />
            </div>

            <BarcodePrintModal
                isOpen={showBarcodeModal}
                onClose={() => {
                    setShowBarcodeModal(false);
                }}
                products={selectedProducts}
            />

            <DialogShell
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                title={t('products.deleteTitle')}
                description={t('products.deleteDescription', { name: confirming?.title })}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setConfirming(null)}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button variant="danger" onClick={handleDelete}>
                            {t('common.buttons.delete')}
                        </Button>
                    </>
                }
            >
                <p className="text-sm text-[var(--m-muted)]">{t('common.messages.confirmDelete')}</p>
            </DialogShell>
        </>
    );
}

function ProductCard({
    product,
    selected,
    onToggle,
    onDelete,
    canEdit,
    canDelete,
}: {
    product: Product;
    selected: boolean;
    onToggle: () => void;
    onDelete: () => void;
    canEdit: boolean;
    canDelete: boolean;
}) {
    const { t } = useTranslation();

    return (
        <article
            className={cn(
                'group overflow-hidden rounded-2xl border bg-[var(--m-surface-solid)] shadow-[var(--m-shadow-soft)] transition-all',
                selected ? 'border-[var(--m-accent)] ring-2 ring-[var(--m-accent-soft)]' : 'border-[var(--m-border)]',
            )}
        >
            <div className="relative aspect-[4/3] overflow-hidden bg-[var(--m-surface-muted)]">
                <div className="absolute left-2 top-2 z-10">
                    <Checkbox
                        checked={selected}
                        onChange={onToggle}
                        aria-label={t('common.a11y.selectName', { name: product.title })}
                    />
                </div>
                <div className="absolute right-2 top-2 z-10 flex flex-col items-end gap-1">
                    {product.is_composite && <Badge tone="accent">{t('products.badgeComposite')}</Badge>}
                    <StockBadge stock={product.stock} />
                </div>
                {product.image ? (
                    <img
                        src={getProductImageUrl(product.image)}
                        alt={product.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <IconPhoto size={40} aria-hidden="true" className="text-[var(--m-faint)]" />
                    </div>
                )}
                {(canEdit || canDelete) && (
                    <div className="absolute inset-0 hidden items-center justify-center gap-2 bg-[var(--m-overlay)] opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:flex [@media(hover:none)]:hidden">
                        {canEdit && (
                            <Link
                                href={route('products.edit', product.id)}
                                aria-label={t('common.a11y.editName', { name: product.title })}
                                className={buttonStyles({ variant: 'secondary', size: 'sm', iconOnly: true })}
                            >
                                <IconPencilCog size={16} aria-hidden="true" />
                            </Link>
                        )}
                        {canDelete && (
                            <IconButton
                                label={t('common.a11y.deleteName', { name: product.title })}
                                variant="danger"
                                size="sm"
                                onClick={onDelete}
                            >
                                <IconTrash size={16} aria-hidden="true" />
                            </IconButton>
                        )}
                    </div>
                )}
            </div>

            <div className="space-y-2 p-3.5">
                <div className="flex items-start justify-between gap-2">
                    <Badge>{product.category?.name ?? t('products.category')}</Badge>
                    {(canEdit || canDelete) && (
                        <div className="flex items-center gap-1 sm:hidden [@media(hover:none)]:flex">
                            {canEdit && (
                                <Link
                                    href={route('products.edit', product.id)}
                                    aria-label={t('common.a11y.editName', { name: product.title })}
                                    className={buttonStyles({ variant: 'ghost', size: 'sm', iconOnly: true })}
                                >
                                    <IconPencilCog size={16} aria-hidden="true" />
                                </Link>
                            )}
                            {canDelete && (
                                <IconButton
                                    label={t('common.a11y.deleteName', { name: product.title })}
                                    variant="ghost"
                                    size="sm"
                                    onClick={onDelete}
                                    className="text-[var(--m-danger)]"
                                >
                                    <IconTrash size={16} aria-hidden="true" />
                                </IconButton>
                            )}
                        </div>
                    )}
                </div>
                <h3 className="line-clamp-2 text-sm font-semibold text-[var(--m-text)]">{product.title}</h3>
                {(product.barcode || product.sku) && (
                    <p className="truncate text-xs text-[var(--m-muted)]">
                        {product.barcode && `Barcode: ${product.barcode}`}
                        {product.barcode && product.sku && ' · '}
                        {product.sku && `SKU: ${product.sku}`}
                    </p>
                )}
                <div className="flex items-baseline justify-between gap-2 border-t border-[var(--m-border)] pt-2">
                    <div>
                        <p className="text-base font-semibold text-[var(--m-accent-text)]">
                            {formatCurrency(product.sell_price)}
                        </p>
                        <p className="text-xs text-[var(--m-muted)]">
                            {t('products.costLabel', { cost: formatCurrency(product.buy_price) })}
                        </p>
                    </div>
                    {product.sell_price > product.buy_price && (
                        <span className="text-xs font-medium text-[var(--m-success)]">
                            +{formatCurrency(product.sell_price - product.buy_price)}
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
}

function StockBadge({ stock }: { stock: number }) {
    const { t } = useTranslation();

    if (stock === 0) return <Badge tone="danger">{t('products.status.outOfStock')}</Badge>;
    if (stock <= 5) return <Badge tone="warning">{t('products.stockLabel', { stock })}</Badge>;
    return <Badge tone="success">{t('products.stockLabel', { stock })}</Badge>;
}

Index.layout = (page) => <DashboardLayout children={page} />;

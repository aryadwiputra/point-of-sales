import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import PromptDialog from '@/Themes/Modern/Components/UI/PromptDialog';
import SearchInput from '@/Themes/Modern/Components/UI/SearchInput';
import { IconArrowLeft, IconTrash } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { formatNumber } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

export default function PriceListItems({ priceList, products }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const [search, setSearch] = useState('');
    const [promptProduct, setPromptProduct] = useState(null);
    const [confirming, setConfirming] = useState(null);

    if (flash?.success) {
        toast.success(flash.success);
    }

    const filtered = products.filter(
        (product) =>
            product.title.toLowerCase().includes(search.toLowerCase()) || (product.sku || '').includes(search),
    );
    const existingProductIds = priceList.items.map((item) => item.product_id);

    const submitPrice = (price) => {
        router.post(route('price-lists.items.update', priceList.id), { product_id: promptProduct.id, price: parseInt(price) });
        setPromptProduct(null);
    };

    const removeItem = () => {
        router.delete(route('price-lists.items.destroy', [priceList.id, confirming.product_id]));
        setConfirming(null);
    };

    return (
        <>
            <Head title={`Price List: ${priceList.name}`} />

            <div className="max-w-4xl space-y-6">
                <PageHeader
                    title={priceList.name}
                    description={t('priceLists.productCount', { count: priceList.items.length })}
                    actions={
                        <Link
                            href={route('price-lists.index')}
                            aria-label={t('priceLists.backToPriceList')}
                            className={buttonStyles({ variant: 'ghost', size: 'sm', iconOnly: true })}
                        >
                            <IconArrowLeft size={20} aria-hidden="true" />
                        </Link>
                    }
                />

                <Card title={t('priceLists.addPrice')} bodyClassName="p-5">
                    <SearchInput
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        label={t('priceLists.searchProduct')}
                        placeholder={t('priceLists.searchProductPlaceholder')}
                        className="mb-3"
                    />
                    {search &&
                        filtered
                            .filter((product) => !existingProductIds.includes(product.id))
                            .slice(0, 10)
                            .map((product) => (
                                <Button
                                    key={product.id}
                                    type="button"
                                    variant="ghost"
                                    fullWidth
                                    onClick={() => setPromptProduct(product)}
                                    className="!h-auto justify-between px-4 py-3 hover:bg-[var(--m-surface-muted)]"
                                >
                                    <span>
                                        {product.title}{' '}
                                        <span className="text-[var(--m-faint)]">({product.sku || '-'})</span>
                                    </span>
                                    <span className="font-medium text-[var(--m-accent)]">{formatNumber(product.sell_price)}</span>
                                </Button>
                            ))}
                </Card>

                <Card bodyClassName="p-0">
                    {priceList.items.length > 0 ? (
                        <div className="divide-y divide-[var(--m-border)]">
                            {priceList.items.map((item) => (
                                <div key={item.id} className="flex items-center gap-4 p-4">
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-[var(--m-text)]">{item.product?.title || '-'}</p>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {item.product?.sku || '-'} • {t('priceLists.normalPrice')}: {formatNumber(item.product?.sell_price)}
                                        </p>
                                    </div>
                                    <span className="font-bold text-[var(--m-accent)]">{formatNumber(item.price)}</span>
                                    <button
                                        type="button"
                                        aria-label={t('common.a11y.deleteName', { name: item.product?.title || 'item' })}
                                        onClick={() => setConfirming(item)}
                                        className={buttonStyles({ variant: 'ghost', size: 'sm', iconOnly: true, className: 'text-[var(--m-danger)]' })}
                                    >
                                        <IconTrash size={18} aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-[var(--m-muted)]">{t('priceLists.emptyItems')}</div>
                    )}
                </Card>

                <PromptDialog
                    open={Boolean(promptProduct)}
                    onClose={() => setPromptProduct(null)}
                    onSubmit={submitPrice}
                    title={t('priceLists.addPrice')}
                    label={t('priceLists.priceFor', { name: promptProduct?.title ?? '' })}
                    defaultValue={String(promptProduct?.sell_price ?? '')}
                />

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={removeItem}
                    title={t('priceLists.deleteItem')}
                    description={t('priceLists.deleteItemDescription', { name: confirming?.product?.title })}
                />
            </div>
        </>
    );
}

PriceListItems.layout = (page) => <DashboardLayout children={page} />;
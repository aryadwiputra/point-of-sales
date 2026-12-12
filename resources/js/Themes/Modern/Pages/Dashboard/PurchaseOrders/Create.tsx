import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import { formatCurrency } from '@/Utils/format';
import { IconArrowLeft, IconPackage, IconPlus, IconTrash } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

export default function Create({ suppliers, products, warehouses = [] }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        supplier_id: '',
        warehouse_id: '',
        document_number: '',
        notes: '',
        items: [],
    });

    const [searchProduct, setSearchProduct] = useState('');
    const filteredProducts = products.filter(
        (p) =>
            p.title.toLowerCase().includes(searchProduct.toLowerCase()) ||
            (p.sku && p.sku.toLowerCase().includes(searchProduct.toLowerCase())),
    );

    const addItem = (product) => {
        if (data.items.some((i) => i.product_id === product.id)) {
            toast.error(t('supplierReturns.duplicateProduct'));
            return;
        }
        setData('items', [
            ...data.items,
            {
                product_id: product.id,
                product_title: product.title,
                product_sku: product.sku || '-',
                qty_ordered: 1,
                unit_price: Number(product.buy_price) || 0,
            },
        ]);
    };

    const removeItem = (index) => {
        setData('items', data.items.filter((_, i) => i !== index));
    };

    const updateItem = (index, key, value) => {
        const items = [...data.items];
        items[index] = { ...items[index], [key]: key === 'qty_ordered' ? parseInt(value) || 0 : Number(value) || 0 };
        setData('items', items);
    };

    const submit = (event) => {
        event.preventDefault();
        if (data.items.length === 0) {
            toast.error(t('supplierReturns.emptyItemsError'));
            return;
        }
        post(route('purchase-orders.store'), {
            onError: () => toast.error(t('purchaseOrders.createFailed')),
        });
    };

    const total = data.items.reduce((sum, item) => sum + item.qty_ordered * item.unit_price, 0);

    return (
        <>
            <Head title={t('purchaseOrders.createTitle')} />
            <div className="mb-6">
                <Link
                    href={route('purchase-orders.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('purchaseOrders.backToList')}
                </Link>
                <PageHeader title={t('purchaseOrders.createTitle')} />
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <Card title={t('purchaseOrders.infoTitle')}>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <Field label={t('suppliers.singular')}>
                                <Select value={data.supplier_id} onChange={(event) => setData('supplier_id', event.target.value)}>
                                    <option value="">{t('supplierReturns.selectSupplier')}</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t('purchaseOrders.targetWarehouse')}>
                                <Select value={data.warehouse_id} onChange={(event) => setData('warehouse_id', event.target.value)}>
                                    <option value="">{t('purchaseOrders.selectWarehouse')}</option>
                                    {warehouses.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.code} — {w.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t('purchaseOrders.documentNumber')}>
                                <Input
                                    type="text"
                                    value={data.document_number}
                                    onChange={(event) => setData('document_number', event.target.value)}
                                    placeholder={t('purchaseOrders.autoGenerateHint')}
                                />
                            </Field>
                            <Field label={t('common.labels.note')} error={errors.notes}>
                                <Input
                                    type="text"
                                    value={data.notes}
                                    onChange={(event) => setData('notes', event.target.value)}
                                    placeholder={t('purchaseOrders.notes')}
                                />
                            </Field>
                        </div>
                    </Card>

                    <Card title={t('purchaseOrders.itemsTitle')}>
                        <div className="mb-4">
                            <Field label={t('supplierReturns.searchProduct')}>
                                <Input
                                    type="search"
                                    value={searchProduct}
                                    onChange={(event) => setSearchProduct(event.target.value)}
                                    placeholder={t('supplierReturns.searchProductPlaceholder')}
                                />
                            </Field>
                        </div>
                        {searchProduct && filteredProducts.length > 0 && (
                            <div className="mb-4 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-[var(--m-border)] p-3">
                                {filteredProducts.map((product) => (
                                    <Button
                                        key={product.id}
                                        type="button"
                                        variant="ghost"
                                        fullWidth
                                        onClick={() => addItem(product)}
                                        className="!h-auto justify-between rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-muted)] px-4 py-3 text-left hover:border-[var(--m-accent)] hover:bg-[var(--m-accent-soft)]"
                                    >
                                        <div>
                                            <p className="font-medium text-[var(--m-text)]">{product.title}</p>
                                            <p className="text-xs text-[var(--m-muted)]">
                                                {product.sku || '-'} &bull; Stok: {product.stock}
                                            </p>
                                        </div>
                                        <span className="text-xs text-[var(--m-muted)]">{formatCurrency(product.buy_price)}</span>
                                    </Button>
                                ))}
                            </div>
                        )}
                        {data.items.length > 0 ? (
                            <Table className="mt-4">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t('products.title')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.quantity')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.price')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.subtotal')}</Table.Th>
                                        <Table.Th className="w-16" />
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {data.items.map((item, index) => (
                                        <Table.Tr key={index}>
                                            <Table.Td>
                                                <p className="font-medium text-[var(--m-text)]">{item.product_title}</p>
                                                <p className="text-xs text-[var(--m-muted)]">{item.product_sku}</p>
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                <Input
                                                    type="number"
                                                    min="1"
                                                    aria-label={`Qty ${item.product_title}`}
                                                    value={item.qty_ordered}
                                                    onChange={(event) => updateItem(index, 'qty_ordered', event.target.value)}
                                                    className="h-10 w-20 text-right"
                                                />
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    step="100"
                                                    aria-label={t('common.a11y.priceFor', { name: item.product_title })}
                                                    value={item.unit_price}
                                                    onChange={(event) => updateItem(index, 'unit_price', event.target.value)}
                                                    className="h-10 w-28 text-right"
                                                />
                                            </Table.Td>
                                            <Table.Td className="text-right font-medium text-[var(--m-text)]">
                                                {formatCurrency(item.qty_ordered * item.unit_price)}
                                            </Table.Td>
                                            <Table.Td className="text-center">
                                                <IconButton
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    label={t('common.a11y.deleteName', { name: item.product_title })}
                                                    onClick={() => removeItem(index)}
                                                    className="text-[var(--m-muted)] hover:text-[var(--m-danger)]"
                                                >
                                                    <IconTrash size={16} aria-hidden="true" />
                                                </IconButton>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                    <Table.Tr>
                                        <Table.Td colSpan={3} className="text-right font-bold text-[var(--m-text)]">
                                            {t('common.labels.total')}
                                        </Table.Td>
                                        <Table.Td className="text-right font-bold text-[var(--m-accent-text)]">
                                            {formatCurrency(total)}
                                        </Table.Td>
                                        <Table.Td />
                                    </Table.Tr>
                                </Table.Tbody>
                            </Table>
                        ) : (
                            <div className="rounded-xl border border-dashed border-[var(--m-border-strong)] p-8 text-center">
                                <IconPackage size={40} aria-hidden="true" className="mx-auto text-[var(--m-faint)]" />
                                <p className="mt-2 text-sm text-[var(--m-muted)]">{t('purchaseOrders.emptyItemsHint2')}</p>
                            </div>
                        )}
                    </Card>

                    <div className="flex justify-end gap-3">
                        <Link href={route('purchase-orders.index')} className={buttonStyles({ variant: 'secondary' })}>
                            {t('common.buttons.cancel')}
                        </Link>
                        <Button type="submit" loading={processing} disabled={processing}>
                            <IconPlus size={18} aria-hidden="true" />
                            {processing ? t('common.labels.saving') : t('purchaseOrders.savePO')}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;
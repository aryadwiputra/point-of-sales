import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import { IconArrowLeft, IconPlus, IconTrash, IconPackage } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

export default function Create({ warehouses, products }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        source_warehouse_id: '',
        destination_warehouse_id: '',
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
            toast.error(t('stockTransfers.duplicateProduct'));
            return;
        }
        setData('items', [
            ...data.items,
            { product_id: product.id, product_title: product.title, product_sku: product.sku || '-', qty: 1 },
        ]);
    };

    const removeItem = (index) => setData('items', data.items.filter((_, i) => i !== index));
    const updateItem = (index, value) => {
        const items = [...data.items];
        items[index] = { ...items[index], qty: Math.max(1, parseInt(value) || 1) };
        setData('items', items);
    };

    const submit = (event) => {
        event.preventDefault();
        if (data.items.length === 0) {
            toast.error(t('stockTransfers.emptyItemsError'));
            return;
        }
        if (data.source_warehouse_id === data.destination_warehouse_id) {
            toast.error(t('stockTransfers.sameWarehouseError'));
            return;
        }
        post(route('stock-transfers.store'), {
            onError: () => toast.error(t('stockTransfers.createFailed')),
        });
    };

    const warehousesExcept = (excludeId) => warehouses.filter((w) => String(w.id) !== String(excludeId));

    return (
        <>
            <Head title={t('stockTransfers.createTitle')} />
            <div className="mb-6">
                <Link
                    href={route('stock-transfers.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('stockTransfers.backToList')}
                </Link>
                <PageHeader title={t('stockTransfers.createTitle')} />
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <Card title={t('stockTransfers.infoTitle')}>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <Field label={t('stockTransfers.sourceWarehouse')} error={errors.source_warehouse_id}>
                                <Select
                                    value={data.source_warehouse_id}
                                    onChange={(event) => setData({ ...data, source_warehouse_id: event.target.value })}
                                >
                                    <option value="">{t('purchaseOrders.selectWarehouse')}</option>
                                    {warehouses.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.code} — {w.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t('stockTransfers.targetWarehouse')} error={errors.destination_warehouse_id}>
                                <Select
                                    value={data.destination_warehouse_id}
                                    onChange={(event) => setData({ ...data, destination_warehouse_id: event.target.value })}
                                >
                                    <option value="">{t('purchaseOrders.selectWarehouse')}</option>
                                    {warehousesExcept(data.source_warehouse_id).map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.code} — {w.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t('stockTransfers.documentNumber')}>
                                <Input
                                    type="text"
                                    value={data.document_number}
                                    onChange={(event) => setData('document_number', event.target.value)}
                                    placeholder={t('stockTransfers.autoGenerateHint')}
                                />
                            </Field>
                            <Field label={t('common.labels.note')}>
                                <Input
                                    type="text"
                                    value={data.notes}
                                    onChange={(event) => setData('notes', event.target.value)}
                                    placeholder={t('common.labels.optional')}
                                />
                            </Field>
                        </div>
                    </Card>

                    <Card title={t('stockTransfers.itemsTitle')}>
                        <div className="mb-4">
                            <Field label={t('stockOpnames.searchProductTitle')}>
                                <Input
                                    type="search"
                                    value={searchProduct}
                                    onChange={(event) => setSearchProduct(event.target.value)}
                                    placeholder={t('stockTransfers.searchProductPlaceholder')}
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
                                                    value={item.qty}
                                                    onChange={(event) => updateItem(index, event.target.value)}
                                                    className="h-10 w-20 text-right"
                                                />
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
                                </Table.Tbody>
                            </Table>
                        ) : (
                            <div className="rounded-xl border border-dashed border-[var(--m-border-strong)] p-8 text-center">
                                <IconPackage size={40} aria-hidden="true" className="mx-auto text-[var(--m-faint)]" />
                                <p className="mt-2 text-sm text-[var(--m-muted)]">{t('stockTransfers.emptyItemsHint')}</p>
                            </div>
                        )}
                    </Card>

                    <div className="flex justify-end gap-3">
                        <Link href={route('stock-transfers.index')} className={buttonStyles({ variant: 'secondary' })}>
                            {t('common.buttons.cancel')}
                        </Link>
                        <Button type="submit" loading={processing} disabled={processing}>
                            <IconPlus size={18} aria-hidden="true" />
                            {processing ? t('common.labels.saving') : t('stockTransfers.saveDraft')}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;
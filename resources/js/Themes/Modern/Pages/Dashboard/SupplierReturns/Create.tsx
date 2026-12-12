import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import { formatCurrency } from '@/Utils/format';
import { IconArrowLeft, IconPlus, IconTrash } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

export default function Create({ suppliers, goodsReceivings, products }) {
    const { t } = useTranslation();
    const { errors } = usePage().props;
    const { data, setData, post, processing } = useForm({
        supplier_id: '',
        goods_receiving_id: '',
        payable_id: '',
        notes: '',
        items: [],
    });

    const [selectedGrId, setSelectedGrId] = useState('');
    const [searchProduct, setSearchProduct] = useState('');

    const selectedGr = goodsReceivings.find((gr) => gr.id === Number(selectedGrId));

    const filteredProducts = products.filter(
        (p) =>
            p.title.toLowerCase().includes(searchProduct.toLowerCase()) ||
            (p.sku && p.sku.toLowerCase().includes(searchProduct.toLowerCase())),
    );

    const addItemFromProduct = (product) => {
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
                qty_returned: 1,
                unit_price: Number(product.buy_price) || 0,
                reason: '',
                notes: '',
            },
        ]);
    };

    const addItemFromGr = (grItem) => {
        if (data.items.some((i) => i.goods_receiving_item_id === grItem.id)) {
            toast.error(t('supplierReturns.duplicateItem'));
            return;
        }
        setData('items', [
            ...data.items,
            {
                goods_receiving_item_id: grItem.id,
                product_id: grItem.product_id,
                product_title: grItem.product?.title || t('common.labels.productHash', { id: grItem.product_id }),
                product_sku: grItem.product?.sku || '-',
                qty_returned: 1,
                unit_price: Number(grItem.purchase_order_item?.unit_price) || 0,
                reason: '',
                notes: '',
            },
        ]);
    };

    const removeItem = (index) => {
        setData('items', data.items.filter((_, i) => i !== index));
    };

    const updateItem = (index, key, value) => {
        const items = [...data.items];
        if (key === 'qty_returned') {
            items[index] = { ...items[index], qty_returned: parseInt(value) || 0 };
        } else if (key === 'unit_price') {
            items[index] = { ...items[index], unit_price: Number(value) || 0 };
        } else {
            items[index] = { ...items[index], [key]: value };
        }
        setData('items', items);
    };

    const submit = (event) => {
        event.preventDefault();
        if (data.items.length === 0) {
            toast.error(t('supplierReturns.emptyItemsError'));
            return;
        }
        if (!data.supplier_id) {
            toast.error(t('supplierReturns.selectSupplierError'));
            return;
        }
        post(route('supplier-returns.store'), {
            onError: () => toast.error(t('supplierReturns.createFailed')),
        });
    };

    const total = data.items.reduce((sum, item) => sum + item.qty_returned * item.unit_price, 0);

    return (
        <>
            <Head title={t('supplierReturns.createTitle')} />
            <div className="mb-6">
                <Link
                    href={route('supplier-returns.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('supplierReturns.backToList')}
                </Link>
                <PageHeader title={t('supplierReturns.createTitle')} />
            </div>

            <form onSubmit={submit} className="max-w-5xl">
                <div className="space-y-6">
                    <Card title={t('supplierReturns.infoTitle')}>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <Field label={t('suppliers.singular')} error={errors.supplier_id}>
                                <Select
                                    value={data.supplier_id}
                                    onChange={(event) => {
                                        setData({ supplier_id: event.target.value, goods_receiving_id: '', payable_id: '', items: [] });
                                        setSelectedGrId('');
                                    }}
                                >
                                    <option value="">{t('supplierReturns.selectSupplier')}</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t('supplierReturns.grOptional')}>
                                <Select
                                    value={selectedGrId}
                                    onChange={(event) => {
                                        setSelectedGrId(event.target.value);
                                        setData('goods_receiving_id', event.target.value);
                                    }}
                                    disabled={!data.supplier_id}
                                >
                                    <option value="">{t('supplierReturns.notLinkedGR')}</option>
                                    {goodsReceivings.map((gr) => (
                                        <option key={gr.id} value={gr.id}>
                                            {gr.document_number} ({gr.items?.length || 0} item)
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t('common.labels.note')}>
                                <Input
                                    type="text"
                                    value={data.notes}
                                    onChange={(event) => setData('notes', event.target.value)}
                                    placeholder={t('supplierReturns.notes')}
                                />
                            </Field>
                        </div>
                    </Card>

                    <Card title={t('supplierReturns.itemsTitle')}>
                        {selectedGr && (
                            <div className="mb-4">
                                <p className="mb-2 text-sm font-medium text-[var(--m-muted)]">
                                    {t('supplierReturns.itemsFromGr', { document: selectedGr.document_number })}
                                </p>
                                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-[var(--m-border)] p-3">
                                    {selectedGr.items?.map((grItem) => {
                                        const outstanding = grItem.qty_received || 0;

                                        return outstanding > 0 ? (
                                            <Button
                                                key={grItem.id}
                                                type="button"
                                                variant="ghost"
                                                fullWidth
                                                onClick={() => addItemFromGr(grItem)}
                                                className="!h-auto justify-between rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-muted)] px-4 py-2 text-left text-sm hover:border-[var(--m-accent)] hover:bg-[var(--m-accent-soft)]"
                                            >
                                                <div>
                                                    <p className="font-medium text-[var(--m-text)]">
                                                        {grItem.product?.title || t('common.labels.productHash', { id: grItem.product_id })}
                                                    </p>
                                                    <p className="text-xs text-[var(--m-muted)]">
                                                        {grItem.product?.sku || '-'} &bull; {t('common.labels.price')}:{' '}
                                                        {formatCurrency(grItem.purchase_order_item?.unit_price || 0)}
                                                    </p>
                                                </div>
                                                <span className="text-xs text-[var(--m-accent-text)]">+ {t('common.buttons.add')}</span>
                                            </Button>
                                        ) : null;
                                    })}
                                </div>
                            </div>
                        )}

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
                                        onClick={() => addItemFromProduct(product)}
                                        className="!h-auto justify-between rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-muted)] px-4 py-3 text-left text-sm hover:border-[var(--m-accent)] hover:bg-[var(--m-accent-soft)]"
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
                                        <Table.Th>{t('supplierReturns.reason')}</Table.Th>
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
                                                    aria-label={t('supplierReturns.qtyForItem', { name: item.product_title })}
                                                    value={item.qty_returned}
                                                    onChange={(event) => updateItem(index, 'qty_returned', event.target.value)}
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
                                            <Table.Td className="text-right font-semibold text-[var(--m-text)]">
                                                {formatCurrency(item.qty_returned * item.unit_price)}
                                            </Table.Td>
                                            <Table.Td>
                                                <Input
                                                    type="text"
                                                    value={item.reason || ''}
                                                    onChange={(event) => updateItem(index, 'reason', event.target.value)}
                                                    aria-label={t('supplierReturns.reasonForItem', { name: item.product_title })}
                                                    placeholder={t('supplierReturns.reasonLabel')}
                                                    className="h-10 w-full"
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
                                    <Table.Tr>
                                        <Table.Td colSpan={3} className="text-right font-bold text-[var(--m-text)]">
                                            {t('common.labels.total')}
                                        </Table.Td>
                                        <Table.Td className="text-right font-bold text-[var(--m-danger)]">{formatCurrency(total)}</Table.Td>
                                        <Table.Td colSpan={2} />
                                    </Table.Tr>
                                </Table.Tbody>
                            </Table>
                        ) : (
                            <div className="rounded-xl border border-dashed border-[var(--m-border-strong)] p-8 text-center">
                                <p className="text-sm text-[var(--m-muted)]">{t('supplierReturns.emptyItemsHint')}</p>
                            </div>
                        )}
                    </Card>

                    <div className="flex justify-end gap-3">
                        <Link href={route('supplier-returns.index')} className={buttonStyles({ variant: 'secondary' })}>
                            {t('common.buttons.cancel')}
                        </Link>
                        <Button type="submit" loading={processing} disabled={processing}>
                            <IconPlus size={18} aria-hidden="true" />
                            {processing ? t('common.labels.saving') : t('supplierReturns.saveReturn')}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;
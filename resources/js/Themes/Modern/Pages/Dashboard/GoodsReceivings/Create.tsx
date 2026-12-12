import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import { IconArrowLeft, IconTruckDelivery } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

export default function Create({ orders }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        purchase_order_id: '',
        notes: '',
        items: [],
    });

    const [selectedPoId, setSelectedPoId] = useState('');
    const selectedOrder = orders.find((o) => o.id === Number(selectedPoId));

    const selectPO = (poId) => {
        setSelectedPoId(poId);
        const order = orders.find((o) => o.id === Number(poId));
        if (order) {
            const initialItems = order.items
                .filter((item) => {
                    const outstanding = item.qty_ordered - (item.qty_received || 0);
                    return outstanding > 0;
                })
                .map((item) => ({
                    purchase_order_item_id: item.id,
                    product_title: item.product?.title || t('common.labels.productHash', { id: item.product_id }),
                    product_sku: item.product?.sku || '-',
                    qty_ordered: item.qty_ordered,
                    qty_received_already: item.qty_received || 0,
                    outstanding: item.qty_ordered - (item.qty_received || 0),
                    qty_received: item.qty_ordered - (item.qty_received || 0),
                    notes: '',
                }));
            setData({
                purchase_order_id: poId,
                notes: '',
                items: initialItems,
            });
        }
    };

    const updateItem = (index, value) => {
        const items = [...data.items];
        const maxQty = items[index].outstanding;
        items[index] = { ...items[index], qty_received: Math.min(parseInt(value) || 0, maxQty) };
        setData('items', items);
    };

    const submit = (event) => {
        event.preventDefault();
        if (!data.purchase_order_id) {
            toast.error(t('goodsReceivings.selectPOFirst'));
            return;
        }
        const validItems = data.items.filter((item) => item.qty_received > 0);
        if (validItems.length === 0) {
            toast.error(t('goodsReceivings.receiveAtLeastOne'));
            return;
        }
        setData('items', validItems);
        post(route('goods-receivings.store'), {
            onSuccess: () => toast.success(t('goodsReceivings.createSuccess')),
            onError: () => toast.error(t('goodsReceivings.createFailed')),
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title={t('purchaseOrders.receiveGoods')} />
            <div className="mb-6">
                <Link
                    href={route('goods-receivings.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('goodsReceivings.backToList')}
                </Link>
                <PageHeader title={t('purchaseOrders.receiveGoods')} />
            </div>

            <form onSubmit={submit} className="max-w-4xl">
                <div className="space-y-6">
                    <Card title={t('goodsReceivings.selectPO')}>
                        <Field label={t('goodsReceivings.purchaseOrder')} error={errors.purchase_order_id}>
                            <Select value={selectedPoId} onChange={(event) => selectPO(event.target.value)}>
                                <option value="">{t('goodsReceivings.selectPOHint')}</option>
                                {orders.map((order) => (
                                    <option key={order.id} value={order.id}>
                                        {order.document_number} - {order.supplier?.name || t('common.labels.withoutSupplier')}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </Card>

                    {selectedOrder && data.items.length > 0 && (
                        <Card title={t('goodsReceivings.itemsReceived')}>
                            <Table className="mt-4">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t('products.title')}</Table.Th>
                                        <Table.Th className="text-right">{t('goodsReceivings.qtyPO')}</Table.Th>
                                        <Table.Th className="text-right">{t('goodsReceivings.alreadyReceived')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.remaining')}</Table.Th>
                                        <Table.Th className="text-right">{t('goodsReceivings.qtyReceived')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.note')}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {data.items.map((item, index) => (
                                        <Table.Tr key={item.purchase_order_item_id}>
                                            <Table.Td>
                                                <p className="font-medium text-[var(--m-text)]">{item.product_title}</p>
                                                <p className="text-xs text-[var(--m-muted)]">{item.product_sku}</p>
                                            </Table.Td>
                                            <Table.Td className="text-right">{item.qty_ordered}</Table.Td>
                                            <Table.Td className="text-right text-[var(--m-muted)]">{item.qty_received_already}</Table.Td>
                                            <Table.Td className="text-right font-semibold text-[var(--m-warning)]">{item.outstanding}</Table.Td>
                                            <Table.Td className="text-right">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    max={item.outstanding}
                                                    aria-label={`Qty diterima ${item.product_title}`}
                                                    value={item.qty_received}
                                                    onChange={(event) => updateItem(index, event.target.value)}
                                                    className="h-10 w-24 text-right"
                                                />
                                            </Table.Td>
                                            <Table.Td className="text-right">
                                                <Input
                                                    type="text"
                                                    value={item.notes || ''}
                                                    onChange={(event) => {
                                                        const items = [...data.items];
                                                        items[index] = { ...items[index], notes: event.target.value };
                                                        setData('items', items);
                                                    }}
                                                    aria-label={t('common.a11y.notesFor', { name: item.product_title })}
                                                    placeholder="-"
                                                    className="h-10 w-32"
                                                />
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Card>
                    )}

                    {selectedOrder && data.items.length > 0 && (
                        <Card title={t('goodsReceivings.receivingNotes')}>
                            <Field label={t('goodsReceivings.receivingNotes')}>
                                <Textarea
                                    value={data.notes}
                                    onChange={(event) => setData('notes', event.target.value)}
                                    rows={3}
                                    placeholder={t('goodsReceivings.receivingNotesPlaceholder')}
                                />
                            </Field>
                        </Card>
                    )}

                    <div className="flex justify-end gap-3">
                        <Link href={route('goods-receivings.index')} className={buttonStyles({ variant: 'secondary' })}>
                            {t('common.buttons.cancel')}
                        </Link>
                        {selectedOrder && data.items.length > 0 && (
                            <Button type="submit" loading={processing} disabled={processing}>
                                <IconTruckDelivery size={18} aria-hidden="true" />
                                {processing ? t('common.labels.saving') : t('goodsReceivings.confirmReceiving')}
                            </Button>
                        )}
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;
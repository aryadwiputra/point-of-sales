import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Select from '@/Themes/Modern/Components/UI/Select';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { IconPlus, IconPencil, IconTrash, IconEye } from '@tabler/icons-react';
import toast from 'react-hot-toast';

export default function PriceLists({ priceLists }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [form, setForm] = useState({ name: '', slug: '', customer_scope: 'all', notes: '', priority: 0 });

    if (flash?.success) {
        toast.success(flash.success);
    }

    const resetForm = () => {
        setForm({ name: '', slug: '', customer_scope: 'all', notes: '', priority: 0 });
        setEditing(null);
        setShowForm(false);
    };

    const openEdit = (priceList) => {
        setEditing(priceList);
        setForm({ name: priceList.name, slug: priceList.slug, customer_scope: priceList.customer_scope, notes: priceList.notes || '', priority: priceList.priority });
        setShowForm(true);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (editing) {
            router.put(route('price-lists.update', editing.id), form, { onSuccess: resetForm });
        } else {
            router.post(route('price-lists.store'), form, { onSuccess: resetForm });
        }
    };

    const handleDelete = () => {
        router.delete(route('price-lists.destroy', confirming.id));
        setConfirming(null);
    };

    const scopeLabel = {
        all: t('common.labels.all'),
        walk_in: t('priceLists.walkIn'),
        registered: t('priceLists.registered'),
        member: t('common.labels.member'),
        segment: t('priceLists.segment'),
    };

    return (
        <>
            <Head title={t('priceLists.pageTitle')} />

            <div className="max-w-4xl space-y-6">
                <PageHeader
                    title={t('priceLists.pageTitle')}
                    description={t('priceLists.subtitle')}
                    actions={
                        <Button onClick={() => { resetForm(); setShowForm(true); }}>
                            <IconPlus size={18} aria-hidden="true" />
                            {t('common.labels.new')}
                        </Button>
                    }
                />

                {showForm && (
                    <Card title={editing ? t('common.buttons.update') : t('priceLists.newTitle')} bodyClassName="p-5">
                        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
                            <div className="grid grid-cols-2 gap-4">
                                <Field label={t('common.labels.name')} required>
                                    <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="h-11" required />
                                </Field>
                                <Field label={t('common.labels.slug')} required>
                                    <Input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className="h-11" required disabled={!!editing} />
                                </Field>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <Field label={t('priceLists.group')}>
                                    <Select value={form.customer_scope} onChange={(event) => setForm({ ...form, customer_scope: event.target.value })} className="h-11">
                                        <option value="all">{t('priceLists.allCustomers')}</option>
                                        <option value="walk_in">{t('priceLists.walkIn')}</option>
                                        <option value="registered">{t('priceLists.registered')}</option>
                                        <option value="member">{t('common.labels.member')}</option>
                                    </Select>
                                </Field>
                                <Field label={t('priceLists.priority')}>
                                    <Input type="number" value={form.priority} onChange={(event) => setForm({ ...form, priority: parseInt(event.target.value) || 0 })} className="h-11" />
                                </Field>
                            </div>
                            <Field label={t('common.labels.note')}>
                                <Textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} rows={2} />
                            </Field>
                            <div className="flex gap-3">
                                <Button type="submit">{editing ? t('common.buttons.update') : t('common.buttons.save')}</Button>
                                <Button variant="secondary" onClick={resetForm}>{t('common.buttons.cancel')}</Button>
                            </div>
                        </form>
                    </Card>
                )}

                <Card bodyClassName="p-0">
                    {priceLists.length > 0 ? (
                        <div className="divide-y divide-[var(--m-border)]">
                            {priceLists.map((priceList) => (
                                <div key={priceList.id} className="flex items-center gap-4 p-4">
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-[var(--m-text)]">
                                            {priceList.name}{' '}
                                            <span className="text-xs font-normal text-[var(--m-faint)]">({priceList.slug})</span>
                                        </p>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {scopeLabel[priceList.customer_scope] || priceList.customer_scope} • {priceList.items_count} {t('priceLists.productCountShort')} • {t('priceLists.priority')}: {priceList.priority}
                                        </p>
                                    </div>
                                    <Link
                                        href={route('price-lists.show', priceList.id)}
                                        aria-label={t('common.a11y.viewName', { name: priceList.name })}
                                        className={buttonStyles({ variant: 'ghost', size: 'sm', iconOnly: true })}
                                    >
                                        <IconEye size={18} aria-hidden="true" />
                                    </Link>
                                    <IconButton
                                        label={`Edit ${priceList.name}`}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => openEdit(priceList)}
                                    >
                                        <IconPencil size={18} aria-hidden="true" />
                                    </IconButton>
                                    <IconButton
                                        label={t('common.a11y.deleteName', { name: priceList.name })}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setConfirming(priceList)}
                                        className="text-[var(--m-danger)]"
                                    >
                                        <IconTrash size={18} aria-hidden="true" />
                                    </IconButton>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-[var(--m-muted)]">{t('priceLists.empty')}</div>
                    )}
                </Card>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t('priceLists.deleteTitle')}
                    description={t('priceLists.deleteDescription', { name: confirming?.name })}
                />
            </div>
        </>
    );
}

PriceLists.layout = (page) => <DashboardLayout children={page} />;
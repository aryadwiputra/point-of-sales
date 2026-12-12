import { useEffect, useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { IconPencil, IconTrash, IconPlus } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';
import { useTranslation } from 'react-i18next';

export default function SuppliersIndex({ suppliers = [] }) {
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const canManageSuppliers = can('suppliers-access');
    const {
        data,
        setData,
        post,
        put,
        delete: destroy,
        processing,
        reset,
    } = useForm({
        name: '',
        phone: '',
        email: '',
        address: '',
    });

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const startEdit = (supplier) => {
        setEditing(supplier.id);
        setData({
            name: supplier.name || '',
            phone: supplier.phone || '',
            email: supplier.email || '',
            address: supplier.address || '',
        });
    };

    const cancel = () => {
        setEditing(null);
        reset();
    };

    const submit = (event) => {
        event.preventDefault();
        if (editing) {
            put(route('suppliers.update', editing), {
                onSuccess: () => cancel(),
            });
        } else {
            post(route('suppliers.store'), {
                onSuccess: () => reset(),
            });
        }
    };

    const remove = () => {
        destroy(route('suppliers.destroy', confirming.id));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t('suppliers.title')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('suppliers.title')}
                    description={t('suppliers.description')}
                    actions={
                        canManageSuppliers && (
                            <Button onClick={cancel}>
                                <IconPlus size={16} aria-hidden="true" />
                                {t('suppliers.add')}
                            </Button>
                        )
                    }
                />

                {canManageSuppliers && (
                    <Card bodyClassName="p-4">
                        <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-4">
                            <Field label={t('common.labels.name')} className="md:col-span-1">
                                <Input value={data.name} onChange={(event) => setData('name', event.target.value)} required />
                            </Field>
                            <Field label={t('customers.phone')}>
                                <Input value={data.phone} onChange={(event) => setData('phone', event.target.value)} />
                            </Field>
                            <Field label={t('common.labels.email')}>
                                <Input type="email" value={data.email} onChange={(event) => setData('email', event.target.value)} />
                            </Field>
                            <Field label={t('customers.address')} className="md:col-span-1">
                                <Textarea rows={1} value={data.address} onChange={(event) => setData('address', event.target.value)} />
                            </Field>
                            <div className="flex gap-2 md:col-span-4">
                                <Button type="submit" disabled={processing}>
                                    {editing ? 'Update' : t('common.buttons.save')}
                                </Button>
                                {editing && (
                                    <Button variant="secondary" onClick={cancel}>
                                        {t('common.buttons.cancel')}
                                    </Button>
                                )}
                            </div>
                        </form>
                    </Card>
                )}

                <Card bodyClassName="!p-0">
                    {suppliers.length ? (
                        <div className="divide-y divide-[var(--m-border)]">
                            {suppliers.map((sup) => (
                                <div key={sup.id} className="flex items-center justify-between p-4">
                                    <div>
                                        <p className="text-sm font-semibold text-[var(--m-text)]">{sup.name}</p>
                                        <p className="text-xs text-[var(--m-muted)]">
                                            {sup.phone || '-'} • {sup.email || '-'}
                                        </p>
                                        {sup.address && (
                                            <p className="text-xs text-[var(--m-muted)]">{sup.address}</p>
                                        )}
                                    </div>
                                    {canManageSuppliers && (
                                        <div className="flex items-center gap-2">
                                            <IconButton label={t('common.a11y.editName', { name: sup.name })} variant="ghost" onClick={() => startEdit(sup)}>
                                                <IconPencil size={16} aria-hidden="true" />
                                            </IconButton>
                                            <IconButton
                                                label={t('common.a11y.deleteName', { name: sup.name })}
                                                variant="ghost"
                                                onClick={() => setConfirming(sup)}
                                                className="text-[var(--m-danger)]"
                                            >
                                                <IconTrash size={16} aria-hidden="true" />
                                            </IconButton>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState title={t('suppliers.empty')} description={t('suppliers.empty')} />
                    )}
                </Card>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={remove}
                    title={t('suppliers.deleteTitle')}
                    description={t('suppliers.deleteDescription', { name: confirming?.name })}
                />
            </div>
        </>
    );
}

SuppliersIndex.layout = (page) => <DashboardLayout children={page} />;
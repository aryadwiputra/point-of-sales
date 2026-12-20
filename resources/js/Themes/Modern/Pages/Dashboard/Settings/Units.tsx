import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, usePage, router } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { IconRulerMeasure, IconPlus, IconPencil, IconTrash } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';

export default function Units({ units = [] }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const canCreate = can('units-create');
    const canUpdate = can('units-update');
    const canDelete = can('units-delete');

    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [form, setForm] = useState({ code: '', name: '', symbol: '' });
    const [errors, setErrors] = useState<Record<string, string | null>>({});

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash]);

    const resetForm = () => {
        setForm({ code: '', name: '', symbol: '' });
        setErrors({});
        setEditing(null);
        setShowForm(false);
    };

    const openEdit = (unit) => {
        setEditing(unit);
        setForm({ code: unit.code, name: unit.name, symbol: unit.symbol });
        setErrors({});
        setShowForm(true);
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        setErrors({});

        if (editing) {
            router.put(route('settings.units.update', editing.id), form, {
                onError: (err) => setErrors(err),
                onSuccess: resetForm,
            });
        } else {
            router.post(route('settings.units.store'), form, {
                onError: (err) => setErrors(err),
                onSuccess: resetForm,
            });
        }
    };

    const handleDelete = () => {
        router.delete(route('settings.units.destroy', confirming.id));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t('settings.units.pageTitle')} />

            <div className="max-w-4xl space-y-6">
                <PageHeader title={t('settings.units.title')} description={t('settings.units.description')} />

                <Card
                    title={t('settings.units.listTitleCount', { count: units.length })}
                    action={
                        canCreate && (
                            <Button size="sm" onClick={() => { resetForm(); setShowForm(true); }}>
                                <IconPlus size={18} aria-hidden="true" />
                                {t('settings.units.addUnit')}
                            </Button>
                        )
                    }
                    bodyClassName="p-0"
                >
                    {units.length > 0 ? (
                        <div className="divide-y divide-[var(--m-border)]">
                            {units.map((unit) => (
                                <div key={unit.id} className="flex items-center gap-4 p-4">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--m-surface-muted)]">
                                        <IconRulerMeasure size={22} className="text-[var(--m-muted)]" aria-hidden="true" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <p className="truncate font-semibold text-[var(--m-text)]">{unit.name}</p>
                                            <Badge tone="accent">{unit.symbol}</Badge>
                                        </div>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {unit.code}
                                            {unit.products_count > 0
                                                ? ` • ${t('settings.units.usedByProducts', { count: unit.products_count })}`
                                                : ''}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        {canUpdate && (
                                            <IconButton
                                                label={`Edit ${unit.name}`}
                                                variant="ghost"
                                                onClick={() => openEdit(unit)}
                                            >
                                                <IconPencil size={18} aria-hidden="true" />
                                            </IconButton>
                                        )}
                                        {canDelete && unit.products_count === 0 && (
                                            <IconButton
                                                label={t('common.a11y.deleteName', { name: unit.name })}
                                                variant="ghost"
                                                onClick={() => setConfirming(unit)}
                                                className="text-[var(--m-danger)]"
                                            >
                                                <IconTrash size={18} aria-hidden="true" />
                                            </IconButton>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState icon={IconRulerMeasure} title={t('settings.units.empty')} />
                    )}
                </Card>

                {showForm && (
                    <Card title={editing ? t('settings.units.editTitle') : t('settings.units.createTitle')} bodyClassName="space-y-4 p-4">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                <Field label={t('common.labels.code')} error={errors.code}>
                                    <Input
                                        placeholder={t('settings.units.codePlaceholder')}
                                        value={form.code}
                                        onChange={(event) => setForm({ ...form, code: event.target.value })}
                                    />
                                </Field>
                                <Field label={t('settings.units.unitName')} error={errors.name}>
                                    <Input
                                        placeholder={t('settings.units.namePlaceholder')}
                                        value={form.name}
                                        onChange={(event) => setForm({ ...form, name: event.target.value })}
                                    />
                                </Field>
                                <Field label={t('settings.units.symbol')} error={errors.symbol}>
                                    <Input
                                        placeholder={t('settings.units.symbolPlaceholder')}
                                        value={form.symbol}
                                        onChange={(event) => setForm({ ...form, symbol: event.target.value })}
                                    />
                                </Field>
                            </div>
                            <div className="flex items-center gap-3">
                                <Button type="submit">{editing ? t('common.buttons.update') : t('common.buttons.save')}</Button>
                                <Button variant="secondary" onClick={resetForm}>
                                    {t('common.buttons.cancel')}
                                </Button>
                            </div>
                        </form>
                    </Card>
                )}

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t('settings.units.deleteTitle')}
                    description={t('settings.units.deleteDescription', { name: confirming?.name })}
                />
            </div>
        </>
    );
}

Units.layout = (page) => <DashboardLayout children={page} />;
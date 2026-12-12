import { useEffect, useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import toast from 'react-hot-toast';
import { IconAlertTriangle, IconDeviceFloppy, IconPencil, IconPlus, IconSearch, IconToolsKitchen2, IconTrash } from '@tabler/icons-react';
import type { NamedEntity, UserEntity, ProductEntity } from '@/Types';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import Checkbox from '@/Themes/Modern/Components/UI/Checkbox';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Select from '@/Themes/Modern/Components/UI/Select';
import Table from '@/Themes/Modern/Components/UI/Table';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { useTranslation } from 'react-i18next';

function Checklist({ items, selected, onToggle, emptyLabel }) {
    if (items.length === 0) {
        return <p className="text-sm text-[var(--m-muted)]">{emptyLabel}</p>;
    }

    return (
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-[var(--m-border)] p-2">
            {items.map((item) => (
                <label key={item.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-[var(--m-surface-tint)]">
                    <Checkbox
                        checked={selected.includes(item.id)}
                        onChange={() => onToggle(item.id)}
                    />
                    <span className="text-[var(--m-text)]">{item.label}</span>
                </label>
            ))}
        </div>
    );
}

const emptyForm = (outletId) => ({
    outlet_id: outletId ?? '',
    name: '',
    sort_order: 0,
    is_active: true,
    category_ids: [],
    user_ids: [],
    product_ids: [],
});

export default function Index({
    outlets = [],
    stations = [],
    categories = [],
    users = [],
    products = [],
    unmappedCategories = [],
    kitchenEnabled = true,
    filters = {},
}: {
    outlets?: { id: number; code: string; name: string }[];
    stations?: (NamedEntity & { outlet_id?: number; sort_order?: number; is_active?: boolean; category_ids?: number[]; user_ids?: number[]; product_ids?: number[] })[];
    categories?: NamedEntity[];
    users?: UserEntity[];
    products?: ProductEntity[];
    unmappedCategories?: NamedEntity[];
    kitchenEnabled?: boolean;
    filters?: { outlet_id?: number };
}) {
    const { flash } = usePage().props;
    const { t } = useTranslation();
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirmingStation, setConfirmingStation] = useState(null);
    const [productSearch, setProductSearch] = useState('');
    const defaultOutletId = filters?.outlet_id ?? outlets[0]?.id ?? null;

    const form = useForm(emptyForm(defaultOutletId));

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    const categoryItems = useMemo(
        () => categories.map((category) => ({ id: category.id, label: category.name })),
        [categories],
    );

    const userItems = useMemo(
        () => users.map((user) => ({ id: user.id, label: `${user.name} (${user.email})` })),
        [users],
    );

    const productItems = useMemo(() => {
        const needle = productSearch.trim().toLowerCase();

        return products
            .filter((product) => !needle || product.title.toLowerCase().includes(needle))
            .slice(0, 100)
            .map((product) => ({ id: product.id, label: product.title }));
    }, [productSearch, products]);

    const openCreate = () => {
        setEditing(null);
        form.setData(emptyForm(defaultOutletId));
        form.clearErrors();
        setProductSearch('');
        setModalOpen(true);
    };

    const openEdit = (station) => {
        setEditing(station);
        form.setData({
            outlet_id: station.outlet_id ?? '',
            name: station.name,
            sort_order: station.sort_order ?? 0,
            is_active: Boolean(station.is_active),
            category_ids: station.category_ids ?? [],
            user_ids: station.user_ids ?? [],
            product_ids: station.product_ids ?? [],
        });
        form.clearErrors();
        setProductSearch('');
        setModalOpen(true);
    };

    const closeModal = () => {
        if (form.processing) {
            return;
        }

        setModalOpen(false);
        setEditing(null);
        form.clearErrors();
    };

    const toggleArray = (field, id) => {
        const current = form.data[field] ?? [];
        form.setData(
            field,
            current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
        );
    };

    const submit = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditing(null);
            },
        };

        if (editing) {
            form.patch(route('kitchen.stations.update', editing.id), options);
            return;
        }

        form.post(route('kitchen.stations.store'), options);
    };

    const destroy = () => {
        if (!confirmingStation) {
            return;
        }

        router.delete(route('kitchen.stations.destroy', confirmingStation.id), {
            preserveScroll: true,
            onFinish: () => setConfirmingStation(null),
        });
    };

    const changeOutlet = (event) => {
        router.get(
            route('kitchen.stations.index'),
            event.target.value ? { outlet_id: event.target.value } : {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const toggleKitchen = () => {
        router.post(
            route('kitchen.settings'),
            { enabled: !kitchenEnabled },
            { preserveScroll: true },
        );
    };

    return (
        <DashboardLayout>
            <Head title={t('kitchen.stationsTitle')} />

            <div className="space-y-5">
                <PageHeader
                    title={t('kitchen.stationsTitle')}
                    description={t('kitchen.stationsSubtitle')}
                    actions={
                        <>
                            <Button
                                variant="secondary"
                                onClick={toggleKitchen}
                            >
                                {t('kitchen.display', {
                                    status: kitchenEnabled
                                        ? t('common.labels.active')
                                        : t('common.labels.inactive'),
                                })}
                            </Button>
                            <Button onClick={openCreate}>
                                <IconPlus size={16} strokeWidth={2} />{t('kitchen.addStation')}
                            </Button>
                        </>
                    }
                />

                <Card>
                    <Field label={t('kitchen.outlet')}>
                        <Select
                            value={defaultOutletId ?? ''}
                            onChange={changeOutlet}
                            fullWidth={false}
                            className="block w-64"
                        >
                            <option value="">{t('kitchen.legacyNoOutlet')}</option>
                            {outlets.map((outlet) => (
                                <option key={outlet.id} value={outlet.id}>
                                    {outlet.name} ({outlet.code})
                                </option>
                            ))}
                        </Select>
                    </Field>
                </Card>

                {unmappedCategories.length > 0 ? (
                    <div className="rounded-xl border border-[var(--m-warning)]/30 bg-[var(--m-warning)]/10 p-4">
                        <div className="flex items-start gap-2">
                            <IconAlertTriangle size={18} strokeWidth={1.8} className="mt-0.5 text-[var(--m-warning)]" />
                            <div>
                                <p className="text-sm font-semibold text-[var(--m-text)]">{t('kitchen.unmappedCategories')}</p>
                                <p className="mt-1 text-sm text-[var(--m-text)]">
                                    {unmappedCategories.map((category) => category.name).join(', ')}
                                </p>
                                <p className="mt-1 text-xs text-[var(--m-muted)]">{t('kitchen.unmappedHint')}</p>
                            </div>
                        </div>
                    </div>
                ) : null}

                <Card bodyClassName="!p-0">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t('kitchen.station')}</Table.Th>
                                <Table.Th>{t('common.labels.category')}</Table.Th>
                                <Table.Th>{t('kitchen.users')}</Table.Th>
                                <Table.Th>{t('kitchen.productOverride')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th className="text-right">{t('common.labels.action')}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {stations.length === 0 ? (
                                <Table.Tr>
                                    <Table.Td colSpan={6} className="py-8 text-center text-sm text-[var(--m-muted)]">
                                        {t('kitchen.noStationsForOutlet')}
                                    </Table.Td>
                                </Table.Tr>
                            ) : (
                                stations.map((station) => (
                                    <Table.Tr key={station.id}>
                                        <Table.Td>
                                            <div className="flex items-center gap-2 font-semibold text-[var(--m-text)]">
                                                <IconToolsKitchen2 size={16} strokeWidth={1.8} className="text-[var(--m-accent)]" />
                                                {station.name}
                                            </div>
                                            <p className="mt-0.5 text-xs text-[var(--m-muted)]">Urutan {station.sort_order}</p>
                                        </Table.Td>
                                        <Table.Td className="text-[var(--m-text)]">{station.category_ids?.length ?? 0}</Table.Td>
                                        <Table.Td className="text-[var(--m-text)]">{station.user_ids?.length ?? 0}</Table.Td>
                                        <Table.Td className="text-[var(--m-text)]">{station.product_ids?.length ?? 0}</Table.Td>
                                        <Table.Td>
                                            <span
                                                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                                    station.is_active
                                                        ? 'bg-[var(--m-success)]/10 text-[var(--m-success)]'
                                                        : 'bg-[var(--m-surface-tint)] text-[var(--m-muted)]'
                                                }`}
                                            >
                                                {station.is_active ? t('common.labels.active') : t('common.labels.inactive')}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex justify-end gap-2">
                                                <IconButton
                                                    label={t('common.a11y.editName', { name: station.name })}
                                                    variant="secondary"
                                                    onClick={() => openEdit(station)}
                                                >
                                                    <IconPencil size={16} strokeWidth={1.8} />
                                                </IconButton>
                                                <IconButton
                                                    label={t('common.a11y.deleteName', { name: station.name })}
                                                    variant="secondary"
                                                    onClick={() => setConfirmingStation(station)}
                                                >
                                                    <IconTrash size={16} strokeWidth={1.8} />
                                                </IconButton>
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            )}
                        </Table.Tbody>
                    </Table>
                </Card>
            </div>

            <DialogShell
                open={modalOpen}
                onClose={closeModal}
                title={editing ? t('kitchen.editStation') : t('kitchen.addStation')}
                size="2xl"
                footer={
                    <>
                        <Button variant="secondary" onClick={closeModal}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button type="submit" form="station-form" loading={form.processing}>
                            <IconDeviceFloppy size={16} strokeWidth={1.8} />
                            {t('common.buttons.save')}
                        </Button>
                    </>
                }
            >
                <form id="station-form" onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label={t('kitchen.outlet')} error={form.errors.outlet_id}>
                            <Select
                                value={form.data.outlet_id ?? ''}
                                onChange={(event) => form.setData('outlet_id', event.target.value)}
                            >
                                <option value="">{t('kitchen.legacyNoOutlet')}</option>
                                {outlets.map((outlet) => (
                                    <option key={outlet.id} value={outlet.id}>
                                        {outlet.name} ({outlet.code})
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('kitchen.stationName')} error={form.errors.name}>
                            <Input
                                type="text"
                                value={form.data.name}
                                onChange={(event) => form.setData('name', event.target.value)}
                                placeholder={t('kitchen.hotKitchen')}
                            />
                        </Field>

                        <Field label={t('common.labels.sortOrder')} error={form.errors.sort_order}>
                            <Input
                                type="number"
                                value={form.data.sort_order}
                                onChange={(event) => form.setData('sort_order', Number(event.target.value) || 0)}
                            />
                        </Field>

                        <label className="flex items-center gap-2 pt-7 text-sm text-[var(--m-text)]">
                            <Checkbox
                                checked={Boolean(form.data.is_active)}
                                onChange={(event) => form.setData('is_active', event.target.checked)}
                            />{t('kitchen.stationActive')}
                        </label>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <p className="mb-1 text-sm font-medium text-[var(--m-text)]">{t('kitchen.categoryMapping')}</p>
                            <Checklist
                                items={categoryItems}
                                selected={form.data.category_ids ?? []}
                                onToggle={(id) => toggleArray('category_ids', id)}
                                emptyLabel={t('kitchen.noCategories')}
                            />
                            {form.errors.category_ids ? (
                                <p className="mt-1 text-xs text-[var(--m-danger)]">{form.errors.category_ids}</p>
                            ) : null}
                        </div>

                        <div>
                            <p className="mb-1 text-sm font-medium text-[var(--m-text)]">{t('kitchen.kitchenUsers')}</p>
                            <Checklist
                                items={userItems}
                                selected={form.data.user_ids ?? []}
                                onToggle={(id) => toggleArray('user_ids', id)}
                                emptyLabel={t('kitchen.noKitchenUsers')}
                            />
                            {form.errors.user_ids ? (
                                <p className="mt-1 text-xs text-[var(--m-danger)]">{form.errors.user_ids}</p>
                            ) : null}
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-[var(--m-text)]">{t('kitchen.productOverride')}</p>
                            <div className="relative">
                                <IconSearch
                                    size={15}
                                    strokeWidth={1.8}
                                    className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[var(--m-muted)]"
                                />
                                <Input
                                    type="search"
                                    aria-label={t('kitchen.searchProduct')}
                                    value={productSearch}
                                    onChange={(event) => setProductSearch(event.target.value)}
                                    placeholder={t('kitchen.searchProductPlaceholder')}
                                    className="w-56 pl-7"
                                />
                            </div>
                        </div>
                        <Checklist
                            items={productItems}
                            selected={form.data.product_ids ?? []}
                            onToggle={(id) => toggleArray('product_ids', id)}
                            emptyLabel={t('kitchen.noMatchingProducts')}
                        />
                        {form.errors.product_ids ? (
                            <p className="mt-1 text-xs text-[var(--m-danger)]">{form.errors.product_ids}</p>
                        ) : null}
                        <p className="mt-1 text-xs text-[var(--m-muted)]">{t('kitchen.overrideHint')}</p>
                    </div>
                </form>
            </DialogShell>

            <ConfirmDialog
                open={Boolean(confirmingStation)}
                onClose={() => setConfirmingStation(null)}
                onConfirm={destroy}
                title={t('kitchen.deleteStation')}
                description={t('kitchen.deleteStationDescription', { name: confirmingStation?.name })}
            />
        </DashboardLayout>
    );
}

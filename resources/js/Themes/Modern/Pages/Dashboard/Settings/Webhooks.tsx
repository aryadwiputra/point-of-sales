import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, router } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Switch from '@/Themes/Modern/Components/UI/Switch';
import Checkbox from '@/Themes/Modern/Components/UI/Checkbox';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { IconWebhook, IconPlus, IconPencil, IconTrash, IconSend, IconCopy, IconCheck, IconRefresh } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';
import { formatDateTime } from '@/Utils/format';
import { modernTone } from '@/Utils/modernTone';

type WebhookForm = {
    name: string;
    url: string;
    description: string;
    secret: string;
    events: string[];
    is_active: boolean;
};

const EMPTY_FORM: WebhookForm = {
    name: '',
    url: '',
    description: '',
    secret: '',
    events: [],
    is_active: true,
};

function eventLabel(t, event) {
    return t(`settings.webhooks.eventsList.${event}`, { defaultValue: event });
}

function deliveryStatus(delivery) {
    if (delivery.delivered_at) return 'delivered';
    if (delivery.failed_at) return 'failed';
    return 'pending';
}

const DELIVERY_TONE: Record<string, string> = {
    delivered: 'success',
    failed: 'danger',
    pending: 'warning',
};

export default function Webhooks({ endpoints = [], deliveries = [], events = [] }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreate = can('webhooks-create');
    const canUpdate = can('webhooks-update');
    const canDelete = can('webhooks-delete');

    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [form, setForm] = useState<WebhookForm>(EMPTY_FORM);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [copiedId, setCopiedId] = useState(null);

    const resetForm = () => {
        setForm(EMPTY_FORM);
        setErrors({});
        setEditing(null);
        setShowForm(false);
    };

    const openCreate = () => {
        resetForm();
        setShowForm(true);
    };

    const openEdit = (endpoint) => {
        setEditing(endpoint);
        setForm({
            name: endpoint.name,
            url: endpoint.url,
            description: endpoint.description || '',
            secret: '',
            events: endpoint.events || [],
            is_active: !!endpoint.is_active,
        });
        setErrors({});
        setShowForm(true);
    };

    const toggleEvent = (event) => {
        setForm((current) => ({
            ...current,
            events: current.events.includes(event)
                ? current.events.filter((item) => item !== event)
                : [...current.events, event],
        }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        setErrors({});

        const payload = {
            name: form.name,
            url: form.url,
            description: form.description || null,
            events: form.events,
            is_active: form.is_active,
            ...(form.secret ? { secret: form.secret } : {}),
        };

        if (editing) {
            router.put(route('settings.webhooks.update', editing.id), payload, {
                preserveScroll: true,
                onError: (err) => setErrors(err),
                onSuccess: () => {
                    toast.success(t('settings.webhooks.updated'));
                    resetForm();
                },
            });
        } else {
            router.post(route('settings.webhooks.store'), payload, {
                preserveScroll: true,
                onError: (err) => setErrors(err),
                onSuccess: () => {
                    toast.success(t('settings.webhooks.created'));
                    resetForm();
                },
            });
        }
    };

    const handleTest = (endpoint) => {
        router.post(route('settings.webhooks.test', endpoint.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.webhooks.testSent')),
            onError: () => toast.error(t('settings.webhooks.actionFailed')),
        });
    };

    const handleRetryDelivery = (delivery) => {
        router.post(route('settings.webhooks.delivery.retry', delivery.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.webhooks.retried')),
            onError: () => toast.error(t('settings.webhooks.actionFailed')),
        });
    };

    const handleDelete = () => {
        router.delete(route('settings.webhooks.destroy', confirming.id), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('settings.webhooks.deleted'));
                setConfirming(null);
            },
            onError: () => toast.error(t('settings.webhooks.actionFailed')),
        });
    };

    const copySecret = (endpoint) => {
        navigator.clipboard?.writeText(endpoint.secret);
        setCopiedId(endpoint.id);
        toast.success(t('settings.webhooks.secretCopied'));
        setTimeout(() => setCopiedId(null), 2000);
    };

    return (
        <>
            <Head title={t('settings.webhooks.pageTitle')} />

            <div className="max-w-5xl space-y-6">
                <PageHeader title={t('settings.webhooks.title')} description={t('settings.webhooks.description')} />

                <p className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] px-4 py-3 text-xs text-[var(--m-muted)]">
                    {t('settings.webhooks.signingHint')}
                </p>

                <Card
                    title={t('settings.webhooks.listTitleCount', { count: endpoints.length })}
                    action={
                        canCreate && (
                            <Button size="sm" onClick={openCreate}>
                                <IconPlus size={18} aria-hidden="true" />
                                {t('settings.webhooks.addWebhook')}
                            </Button>
                        )
                    }
                    bodyClassName="p-0"
                >
                    {endpoints.length > 0 ? (
                        <div className="divide-y divide-[var(--m-border)]">
                            {endpoints.map((endpoint) => (
                                <div key={endpoint.id} className="space-y-3 p-4">
                                    <div className="flex items-start gap-4">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--m-surface-muted)]">
                                            <IconWebhook size={22} className="text-[var(--m-muted)]" aria-hidden="true" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="truncate font-semibold text-[var(--m-text)]">{endpoint.name}</p>
                                                <Badge tone={modernTone(endpoint.is_active ? 'success' : 'slate')}>
                                                    {endpoint.is_active ? t('settings.webhooks.active') : t('settings.webhooks.inactive')}
                                                </Badge>
                                            </div>
                                            <p className="mt-0.5 truncate font-mono text-xs text-[var(--m-muted)]">{endpoint.url}</p>
                                            {endpoint.description && (
                                                <p className="mt-1 text-sm text-[var(--m-muted)]">{endpoint.description}</p>
                                            )}
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1">
                                            {canUpdate && (
                                                <IconButton label={t('settings.webhooks.copySecret')} variant="ghost" onClick={() => copySecret(endpoint)}>
                                                    {copiedId === endpoint.id ? <IconCheck size={18} aria-hidden="true" /> : <IconCopy size={18} aria-hidden="true" />}
                                                </IconButton>
                                            )}
                                            {canUpdate && (
                                                <IconButton label={t('settings.webhooks.test')} variant="ghost" onClick={() => handleTest(endpoint)}>
                                                    <IconSend size={18} aria-hidden="true" />
                                                </IconButton>
                                            )}
                                            {canUpdate && (
                                                <IconButton label={`Edit ${endpoint.name}`} variant="ghost" onClick={() => openEdit(endpoint)}>
                                                    <IconPencil size={18} aria-hidden="true" />
                                                </IconButton>
                                            )}
                                            {canDelete && (
                                                <IconButton
                                                    label={t('common.a11y.deleteName', { name: endpoint.name })}
                                                    variant="ghost"
                                                    onClick={() => setConfirming(endpoint)}
                                                    className="text-[var(--m-danger)]"
                                                >
                                                    <IconTrash size={18} aria-hidden="true" />
                                                </IconButton>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 pl-14">
                                        {(endpoint.events || []).map((event) => (
                                            <span
                                                key={event}
                                                className="rounded-lg bg-[var(--m-surface-muted)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--m-muted)]"
                                            >
                                                {event}
                                            </span>
                                        ))}
                                        <span className="ml-auto text-xs text-[var(--m-faint)]">
                                            {t('settings.webhooks.lastSuccess')}: {endpoint.last_success_at ? formatDateTime(endpoint.last_success_at) : t('settings.webhooks.never')}
                                            {' · '}
                                            {t('settings.webhooks.lastFailure')}: {endpoint.last_failure_at ? formatDateTime(endpoint.last_failure_at) : t('settings.webhooks.never')}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center">
                            <IconWebhook size={48} className="mx-auto mb-3 text-[var(--m-faint)]" aria-hidden="true" />
                            <p className="text-[var(--m-muted)]">{t('settings.webhooks.empty')}</p>
                        </div>
                    )}
                </Card>

                {showForm && (
                    <Card title={editing ? t('settings.webhooks.editTitle') : t('settings.webhooks.createTitle')} bodyClassName="space-y-4 p-4">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <Field label={t('settings.webhooks.name')} error={errors.name}>
                                    <Input
                                        placeholder={t('settings.webhooks.namePlaceholder')}
                                        value={form.name}
                                        onChange={(event) => setForm({ ...form, name: event.target.value })}
                                    />
                                </Field>
                                <Field label={t('settings.webhooks.url')} error={errors.url}>
                                    <Input
                                        placeholder={t('settings.webhooks.urlPlaceholder')}
                                        value={form.url}
                                        onChange={(event) => setForm({ ...form, url: event.target.value })}
                                    />
                                </Field>
                            </div>

                            <Field label={t('settings.webhooks.descriptionLabel')} error={errors.description}>
                                <Input
                                    placeholder={t('settings.webhooks.descriptionPlaceholder')}
                                    value={form.description}
                                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                                />
                            </Field>

                            <Field label={t('settings.webhooks.secret')} error={errors.secret}>
                                <Input
                                    placeholder={editing ? t('settings.webhooks.secretKeepHint') : t('settings.webhooks.secretHint')}
                                    value={form.secret}
                                    onChange={(event) => setForm({ ...form, secret: event.target.value })}
                                />
                            </Field>

                            <Field label={t('settings.webhooks.events')} error={errors.events}>
                                <div className="space-y-2">
                                    {events.map((event) => {
                                        const checked = form.events.includes(event);
                                        return (
                                            <label
                                                key={event}
                                                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                                                    checked
                                                        ? 'border-[var(--m-accent)] bg-[var(--m-accent-soft)]/40'
                                                        : 'border-[var(--m-border)]'
                                                }`}
                                            >
                                                <Checkbox
                                                    checked={checked}
                                                    onChange={() => toggleEvent(event)}
                                                    className="mt-0.5"
                                                />
                                                <span>
                                                    <span className="block font-mono text-sm font-semibold text-[var(--m-text)]">{event}</span>
                                                    <span className="block text-xs text-[var(--m-muted)]">{eventLabel(t, event)}</span>
                                                </span>
                                            </label>
                                        );
                                    })}
                                    <p className="text-xs text-[var(--m-muted)]">{t('settings.webhooks.eventsHint')}</p>
                                </div>
                            </Field>

                            <Switch
                                checked={!!form.is_active}
                                onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
                                label={t('settings.webhooks.active')}
                                description={t('settings.webhooks.activeHint')}
                            />

                            <div className="flex items-center gap-3">
                                <Button type="submit">{editing ? t('common.buttons.update') : t('common.buttons.save')}</Button>
                                <Button variant="secondary" onClick={resetForm}>
                                    {t('common.buttons.cancel')}
                                </Button>
                            </div>
                        </form>
                    </Card>
                )}

                <Card title={t('settings.webhooks.deliveries')} bodyClassName="p-0">
                    {deliveries.length > 0 ? (
                        <div className="divide-y divide-[var(--m-border)]">
                            {deliveries.map((delivery) => {
                                const status = deliveryStatus(delivery);

                                return (
                                    <div key={delivery.id} className="flex items-center gap-3 p-4">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="rounded-lg bg-[var(--m-surface-muted)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--m-muted)]">
                                                    {delivery.event}
                                                </span>
                                                <span className="truncate text-sm font-semibold text-[var(--m-text)]">
                                                    {delivery.endpoint_name}
                                                </span>
                                            </div>
                                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--m-muted)]">
                                                <span>{delivery.created_at ? formatDateTime(delivery.created_at) : '-'}</span>
                                                <span>{t('settings.webhooks.columns.attempts')}: {delivery.attempts}</span>
                                                {delivery.response_status !== null && <span>HTTP {delivery.response_status}</span>}
                                                {delivery.last_error && (
                                                    <span className="max-w-md truncate text-[var(--m-danger)]">{delivery.last_error}</span>
                                                )}
                                            </div>
                                        </div>
                                        {status !== 'delivered' && canUpdate && (
                                            <IconButton label={t('settings.webhooks.retry')} variant="ghost" onClick={() => handleRetryDelivery(delivery)}>
                                                <IconRefresh size={18} aria-hidden="true" />
                                            </IconButton>
                                        )}
                                        <Badge tone={modernTone(DELIVERY_TONE[status])}>
                                            {t(`settings.webhooks.deliveryStatus.${status}`)}
                                        </Badge>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-6 text-center text-sm text-[var(--m-muted)]">
                            {t('settings.webhooks.noDeliveries')}
                        </div>
                    )}
                </Card>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t('settings.webhooks.deleteTitle')}
                    description={t('settings.webhooks.deleteDescription', { name: confirming?.name })}
                />
            </div>
        </>
    );
}

Webhooks.layout = (page) => <DashboardLayout children={page} />;
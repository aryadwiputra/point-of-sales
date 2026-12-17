import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Head, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconWebhook,
    IconPlus,
    IconPencil,
    IconTrash,
    IconSend,
    IconCopy,
    IconCheck,
    IconRefresh,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useAuthorization } from "@/Utils/authorization";
import { formatDateTime } from "@/Utils/format";
import Badge from "@/Components/UI/Badge";
import Button, { IconButton } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Switch from "@/Components/UI/Switch";
import Checkbox from "@/Components/UI/Checkbox";

type WebhookForm = {
    name: string;
    url: string;
    description: string;
    secret: string;
    events: string[];
    is_active: boolean;
};

const EMPTY_FORM: WebhookForm = {
    name: "",
    url: "",
    description: "",
    secret: "",
    events: [],
    is_active: true,
};

function eventLabel(t, event) {
    return t(`settings.webhooks.eventsList.${event}`, { defaultValue: event });
}

function deliveryStatus(delivery) {
    if (delivery.delivered_at) return "delivered";
    if (delivery.failed_at) return "failed";
    return "pending";
}

const DELIVERY_TONE: Record<string, "success" | "danger" | "warning"> = {
    delivered: "success",
    failed: "danger",
    pending: "warning",
};

export default function Webhooks({ endpoints = [], deliveries = [], events = [] }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreate = can("webhooks-create");
    const canUpdate = can("webhooks-update");
    const canDelete = can("webhooks-delete");

    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<any>(null);
    const [confirming, setConfirming] = useState<any>(null);
    const [form, setForm] = useState<WebhookForm>(EMPTY_FORM);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [copiedId, setCopiedId] = useState<number | null>(null);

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
            description: endpoint.description || "",
            secret: "",
            events: endpoint.events || [],
            is_active: !!endpoint.is_active,
        });
        setErrors({});
        setShowForm(true);
    };

    const toggleEvent = (event: string) => {
        setForm((current) => ({
            ...current,
            events: current.events.includes(event)
                ? current.events.filter((item) => item !== event)
                : [...current.events, event],
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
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
            router.put(route("settings.webhooks.update", editing.id), payload, {
                preserveScroll: true,
                onError: (err) => setErrors(err),
                onSuccess: () => {
                    toast.success(t("settings.webhooks.updated"));
                    resetForm();
                },
            });
        } else {
            router.post(route("settings.webhooks.store"), payload, {
                preserveScroll: true,
                onError: (err) => setErrors(err),
                onSuccess: () => {
                    toast.success(t("settings.webhooks.created"));
                    resetForm();
                },
            });
        }
    };

    const handleTest = (endpoint) => {
        router.post(route("settings.webhooks.test", endpoint.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("settings.webhooks.testSent")),
            onError: () => toast.error(t("settings.webhooks.actionFailed")),
        });
    };
    const handleRetryDelivery = (delivery) => {
        router.post(route("settings.webhooks.delivery.retry", delivery.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("settings.webhooks.retried")),
            onError: () => toast.error(t("settings.webhooks.actionFailed")),
        });
    };

    const handleDelete = () => {
        router.delete(route("settings.webhooks.destroy", confirming.id), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t("settings.webhooks.deleted"));
                setConfirming(null);
            },
            onError: () => toast.error(t("settings.webhooks.actionFailed")),
        });
    };

    const copySecret = (endpoint) => {
        navigator.clipboard?.writeText(endpoint.secret);
        setCopiedId(endpoint.id);
        toast.success(t("settings.webhooks.secretCopied"));
        setTimeout(() => setCopiedId(null), 2000);
    };

    return (
        <>
            <Head title={t("settings.webhooks.pageTitle")} />

            <PageHeader
                className="mb-6"
                title={t("settings.webhooks.title")}
                description={t("settings.webhooks.description")}
            />

            <div className="max-w-5xl space-y-6">
                <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
                    {t("settings.webhooks.signingHint")}
                </p>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {t("settings.webhooks.listTitleCount", { count: endpoints.length })}
                        </h3>
                        {canCreate && (
                            <Button size="sm" onClick={openCreate}>
                                <IconPlus size={18} />
                                {t("settings.webhooks.addWebhook")}
                            </Button>
                        )}
                    </div>

                    {endpoints.length > 0 ? (
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {endpoints.map((endpoint) => (
                                <div key={endpoint.id} className="p-4 space-y-3">
                                    <div className="flex items-start gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                            <IconWebhook size={22} className="text-slate-500" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <p className="font-semibold text-slate-800 dark:text-white truncate">
                                                    {endpoint.name}
                                                </p>
                                                <Badge tone={endpoint.is_active ? "success" : "slate"}>
                                                    {endpoint.is_active
                                                        ? t("settings.webhooks.active")
                                                        : t("settings.webhooks.inactive")}
                                                </Badge>
                                            </div>
                                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                {endpoint.url}
                                            </p>
                                            {endpoint.description && (
                                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                                    {endpoint.description}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            {canUpdate && (
                                                <IconButton
                                                    label={t("settings.webhooks.copySecret")}
                                                    variant="ghost"
                                                    onClick={() => copySecret(endpoint)}
                                                >
                                                    {copiedId === endpoint.id ? <IconCheck size={18} /> : <IconCopy size={18} />}
                                                </IconButton>
                                            )}
                                            {canUpdate && (
                                                <IconButton
                                                    label={t("settings.webhooks.test")}
                                                    variant="ghost"
                                                    onClick={() => handleTest(endpoint)}
                                                >
                                                    <IconSend size={18} />
                                                </IconButton>
                                            )}
                                            {canUpdate && (
                                                <IconButton
                                                    label={`Edit ${endpoint.name}`}
                                                    variant="ghost"
                                                    onClick={() => openEdit(endpoint)}
                                                >
                                                    <IconPencil size={18} />
                                                </IconButton>
                                            )}
                                            {canDelete && (
                                                <IconButton
                                                    label={t("common.a11y.deleteName", { name: endpoint.name })}
                                                    variant="ghost"
                                                    onClick={() => setConfirming(endpoint)}
                                                    className="text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20"
                                                >
                                                    <IconTrash size={18} />
                                                </IconButton>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 pl-14">
                                        {(endpoint.events || []).map((event) => (
                                            <span
                                                key={event}
                                                className="px-2 py-0.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 font-mono"
                                            >
                                                {event}
                                            </span>
                                        ))}
                                        <span className="text-xs text-slate-400 ml-auto">
                                            {t("settings.webhooks.lastSuccess")}:{" "}
                                            {endpoint.last_success_at
                                                ? formatDateTime(endpoint.last_success_at)
                                                : t("settings.webhooks.never")}
                                            {" · "}
                                            {t("settings.webhooks.lastFailure")}:{" "}
                                            {endpoint.last_failure_at
                                                ? formatDateTime(endpoint.last_failure_at)
                                                : t("settings.webhooks.never")}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center">
                            <IconWebhook size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                            <p className="text-slate-500 dark:text-slate-400">{t("settings.webhooks.empty")}</p>
                        </div>
                    )}
                </div>

                {showForm && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {editing ? t("settings.webhooks.editTitle") : t("settings.webhooks.createTitle")}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Field label={t("settings.webhooks.name")} error={errors.name}>
                                    <Input
                                        placeholder={t("settings.webhooks.namePlaceholder")}
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    />
                                </Field>
                                <Field label={t("settings.webhooks.url")} error={errors.url}>
                                    <Input
                                        placeholder={t("settings.webhooks.urlPlaceholder")}
                                        value={form.url}
                                        onChange={(e) => setForm({ ...form, url: e.target.value })}
                                    />
                                </Field>
                            </div>

                            <Field label={t("settings.webhooks.descriptionLabel")} error={errors.description}>
                                <Input
                                    placeholder={t("settings.webhooks.descriptionPlaceholder")}
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                />
                            </Field>

                            <Field label={t("settings.webhooks.secret")} error={errors.secret}>
                                <Input
                                    placeholder={
                                        editing
                                            ? t("settings.webhooks.secretKeepHint")
                                            : t("settings.webhooks.secretHint")
                                    }
                                    value={form.secret}
                                    onChange={(e) => setForm({ ...form, secret: e.target.value })}
                                />
                            </Field>

                            <Field label={t("settings.webhooks.events")} error={errors.events}>
                                <div className="space-y-2">
                                    {events.map((event) => {
                                        const checked = form.events.includes(event);
                                        return (
                                            <label
                                                key={event}
                                                className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition ${
                                                    checked
                                                        ? "border-primary-400 bg-primary-50 dark:border-primary-700 dark:bg-primary-950/20"
                                                        : "border-slate-200 dark:border-slate-800"
                                                }`}
                                            >
                                                <Checkbox
                                                    checked={checked}
                                                    onChange={() => toggleEvent(event)}
                                                    className="mt-0.5"
                                                />
                                                <span>
                                                    <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200 font-mono">
                                                        {event}
                                                    </span>
                                                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                                                        {eventLabel(t, event)}
                                                    </span>
                                                </span>
                                            </label>
                                        );
                                    })}
                                    <p className="text-xs text-slate-400">{t("settings.webhooks.eventsHint")}</p>
                                </div>
                            </Field>

                            <Switch
                                checked={!!form.is_active}
                                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                label={t("settings.webhooks.active")}
                                description={t("settings.webhooks.activeHint")}
                            />

                            <div className="flex items-center gap-3">
                                <Button type="submit">{editing ? t("common.buttons.update") : t("common.buttons.save")}</Button>
                                <Button variant="secondary" onClick={resetForm}>
                                    {t("common.buttons.cancel")}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {t("settings.webhooks.deliveries")}
                        </h3>
                    </div>
                    {deliveries.length > 0 ? (
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {deliveries.map((delivery) => {
                                const status = deliveryStatus(delivery);
                                return (
                                    <div key={delivery.id} className="p-4 flex items-center gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="px-2 py-0.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 font-mono">
                                                    {delivery.event}
                                                </span>
                                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
                                                    {delivery.endpoint_name}
                                                </span>
                                            </div>
                                            <div className="mt-1 text-xs text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5">
                                                <span>{delivery.created_at ? formatDateTime(delivery.created_at) : "-"}</span>
                                                <span>
                                                    {t("settings.webhooks.columns.attempts")}: {delivery.attempts}
                                                </span>
                                                {delivery.response_status !== null && (
                                                    <span>HTTP {delivery.response_status}</span>
                                                )}
                                                {delivery.last_error && (
                                                    <span className="text-danger-500 truncate max-w-md">{delivery.last_error}</span>
                                                )}
                                            </div>
                                        </div>
                                        {status !== "delivered" && canUpdate && (
                                            <IconButton
                                                label={t("settings.webhooks.retry")}
                                                variant="ghost"
                                                onClick={() => handleRetryDelivery(delivery)}
                                            >
                                                <IconRefresh size={18} />
                                            </IconButton>
                                        )}
                                        <Badge tone={DELIVERY_TONE[status]}>{t(`settings.webhooks.deliveryStatus.${status}`)}</Badge>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                            {t("settings.webhooks.noDeliveries")}
                        </div>
                    )}
                </div>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t("settings.webhooks.deleteTitle")}
                    description={t("settings.webhooks.deleteDescription", { name: confirming?.name })}
                />
            </div>
        </>
    );
}

Webhooks.layout = (page) => <DashboardLayout children={page} />;

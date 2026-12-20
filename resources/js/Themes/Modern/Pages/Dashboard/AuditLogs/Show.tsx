import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import type { ComponentType, ReactNode } from 'react';
import { formatDateTime } from '@/Utils/format';
import { IconArrowLeft, IconDeviceDesktopAnalytics, IconUser } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

const renderValue = (value) => {
    if (value === null || value === undefined || value === '') {
        return '-';
    }

    if (typeof value === 'boolean') {
        return value ? 'true' : 'false';
    }

    if (Array.isArray(value) || typeof value === 'object') {
        return JSON.stringify(value, null, 2);
    }

    return String(value);
};

function KeyValueTable({ data }) {
    const { t } = useTranslation();
    const entries = Object.entries(data || {});

    if (entries.length === 0) {
        return (
            <Card bodyClassName="p-0">
                <p className="px-5 py-8 text-center text-sm text-[var(--m-muted)]">{t('auditLogs.noData')}</p>
            </Card>
        );
    }

    return (
        <Card bodyClassName="p-0">
            <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                    <tbody className="divide-y divide-[var(--m-border)]">
                        {entries.map(([key, value]) => (
                            <tr key={key}>
                                <td className="w-64 whitespace-normal bg-[var(--m-surface-muted)] px-4 py-3 font-medium align-top text-[var(--m-text)]">
                                    {key}
                                </td>
                                <td className="whitespace-normal px-4 py-3 align-top text-[var(--m-text)]">
                                    <pre className="whitespace-pre-wrap break-words font-sans">
                                        {renderValue(value)}
                                    </pre>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}

function InfoCard({ title, icon: Icon = null, children }: { title: string; icon?: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>; children: ReactNode }) {
    return (
        <Card bodyClassName="p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                {Icon ? <Icon size={14} aria-hidden={true} /> : null}
                {title}
            </p>
            <div className="mt-2 text-sm font-semibold text-[var(--m-text)]">{children}</div>
        </Card>
    );
}

export default function Show({ auditLog }) {
    const { t } = useTranslation();

    return (
        <>
            <Head title={`Audit Log ${auditLog.id}`} />

            <div className="space-y-6">
                <div>
                    <Link
                        href={route('audit-logs.index')}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] transition hover:text-[var(--m-accent)]"
                    >
                        <IconArrowLeft size={16} aria-hidden="true" />
                        {t('auditLogs.back')}
                    </Link>
                    <PageHeader
                        title={t('auditLogs.detailTitle')}
                        description={t('auditLogs.subtitle')}
                    />
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <InfoCard title={t('auditLogs.time')}>
                        {formatDateTime(auditLog.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                    </InfoCard>
                    <InfoCard title={t('auditLogs.actor')} icon={IconUser}>
                        {auditLog.user?.name || t('auditLogs.system')}
                        <p className="mt-1 text-xs font-normal text-[var(--m-muted)]">{auditLog.user?.email || '-'}</p>
                    </InfoCard>
                    <InfoCard title={t('auditLogs.target')}>
                        {auditLog.target_label || '-'}
                        <p className="mt-1 text-xs font-normal text-[var(--m-muted)]">
                            {auditLog.auditable_type || '-'}#{auditLog.auditable_id || '-'}
                        </p>
                    </InfoCard>
                    <InfoCard title={t('auditLogs.client')} icon={IconDeviceDesktopAnalytics}>
                        {auditLog.ip_address || '-'}
                        <p className="mt-1 line-clamp-2 text-xs font-normal text-[var(--m-muted)]">
                            {auditLog.user_agent || '-'}
                        </p>
                    </InfoCard>
                </div>

                <Card title={t('auditLogs.description')} bodyClassName="p-5">
                    <p className="text-sm leading-relaxed text-[var(--m-text)]">{auditLog.description}</p>
                </Card>

                <div className="grid gap-6 xl:grid-cols-2">
                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('auditLogs.before')}</h2>
                        <KeyValueTable data={auditLog.before || {}} />
                    </div>
                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('auditLogs.after')}</h2>
                        <KeyValueTable data={auditLog.after || {}} />
                    </div>
                </div>

                <div className="space-y-3">
                    <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('auditLogs.meta')}</h2>
                    <KeyValueTable data={auditLog.meta || {}} />
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
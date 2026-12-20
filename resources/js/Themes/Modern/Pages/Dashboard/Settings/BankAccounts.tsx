import { useEffect, useState } from 'react';
import { Head, usePage, router, Link } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Switch from '@/Themes/Modern/Components/UI/Switch';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { IconBuildingBank, IconPlus, IconPencil, IconTrash } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';
import { useTranslation } from 'react-i18next';

export default function BankAccounts({ bankAccounts = [] }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const canUpdatePaymentSettings = can('payment-settings-update');

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash]);

    const handleDelete = () => {
        router.delete(route('settings.bank-accounts.destroy', confirming.id));
        setConfirming(null);
    };

    const handleToggle = (bank) => {
        router.patch(route('settings.bank-accounts.toggle', bank.id));
    };

    return (
        <>
            <Head title={t('settings.bankAccounts.pageTitle')} />

            <div className="max-w-3xl space-y-6">
                <PageHeader
                    title={t('settings.bankAccounts.title')}
                    description={t('settings.bankAccounts.description')}
                />

                <Card
                    title={t('settings.bankAccounts.listTitleCount', { count: bankAccounts.length })}
                    action={
                        canUpdatePaymentSettings && (
                            <Link href={route('settings.bank-accounts.create')} className={buttonStyles({ size: 'sm' })}>
                                <IconPlus size={18} aria-hidden="true" />
                                {t('settings.bankAccounts.addBank')}
                            </Link>
                        )
                    }
                    bodyClassName="p-0"
                >
                    {bankAccounts.length > 0 ? (
                        <div className="divide-y divide-[var(--m-border)]">
                            {bankAccounts.map((bank) => (
                                <div
                                    key={bank.id}
                                    className={`flex items-center gap-4 p-4 ${bank.is_active ? '' : 'opacity-50'}`}
                                >
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--m-surface-muted)]">
                                        {bank.logo_url ? (
                                            <img src={bank.logo_url} alt={bank.bank_name} className="max-h-full max-w-full object-contain" />
                                        ) : (
                                            <IconBuildingBank size={24} className="text-[var(--m-muted)]" aria-hidden="true" />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-[var(--m-text)]">{bank.bank_name}</p>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {bank.account_number} • {bank.account_name}
                                        </p>
                                    </div>
                                    {canUpdatePaymentSettings && (
                                        <div className="flex items-center gap-2">
                                            <Switch
                                                checked={bank.is_active}
                                                onChange={() => handleToggle(bank)}
                                                label={bank.is_active ? t('common.labels.active') : t('common.labels.inactive')}
                                            />
                                            <Link
                                                href={route('settings.bank-accounts.edit', bank.id)}
                                                aria-label={`Edit ${bank.bank_name}`}
                                                className={buttonStyles({ variant: 'ghost', size: 'sm', iconOnly: true })}
                                            >
                                                <IconPencil size={18} aria-hidden="true" />
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => setConfirming(bank)}
                                                aria-label={t('common.a11y.deleteName', { name: bank.bank_name })}
                                                className={buttonStyles({ variant: 'ghost', size: 'sm', iconOnly: true, className: 'text-[var(--m-danger)]' })}
                                            >
                                                <IconTrash size={18} aria-hidden="true" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center">
                            <IconBuildingBank size={48} className="mx-auto mb-3 text-[var(--m-faint)]" aria-hidden="true" />
                            <p className="text-[var(--m-muted)]">{t('settings.bankAccounts.empty')}</p>
                        </div>
                    )}
                </Card>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t('settings.bankAccounts.deleteTitle')}
                    description={t('settings.bankAccounts.deleteDescription', { name: confirming?.bank_name })}
                />
            </div>
        </>
    );
}

BankAccounts.layout = (page) => <DashboardLayout children={page} />;
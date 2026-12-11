import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import AppearanceForm from '@/Themes/Modern/Components/App/AppearanceForm';

export default function Appearance() {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('appearance.title')} />

            <div className="space-y-5">
                <PageHeader
                    eyebrow={t('appearance.eyebrow')}
                    title={t('appearance.title')}
                    description={t('appearance.subtitle')}
                />

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                    <Card bodyClassName="p-5 sm:p-6">
                        <AppearanceForm />
                    </Card>

                    <aside className="space-y-3">
                        <Card title={t('appearance.aboutTitle')} bodyClassName="space-y-3 p-4">
                            <p className="text-sm leading-relaxed text-[var(--m-muted)]">{t('appearance.aboutBody')}</p>
                            <p className="text-sm leading-relaxed text-[var(--m-muted)]">{t('appearance.aboutClassic')}</p>
                        </Card>
                    </aside>
                </div>
            </div>
        </>
    );
}

Appearance.layout = (page) => <DashboardLayout children={page} />;

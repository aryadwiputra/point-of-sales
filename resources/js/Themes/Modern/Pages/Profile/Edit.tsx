import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import UpdateProfileInformationForm from '@/Themes/Modern/Components/Profile/UpdateProfileInformationForm';
import UpdatePasswordForm from '@/Themes/Modern/Components/Profile/UpdatePasswordForm';
import DeleteUserForm from '@/Themes/Modern/Components/Profile/DeleteUserForm';
import { useTranslation } from 'react-i18next';

export default function Edit() {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('profile.title')} />

            <div className="max-w-3xl space-y-6">
                <PageHeader title={t('profile.title')} />

                <Card bodyClassName="p-5 sm:p-8">
                    <UpdateProfileInformationForm className="max-w-xl" />
                </Card>

                <Card bodyClassName="p-5 sm:p-8">
                    <UpdatePasswordForm className="max-w-xl" />
                </Card>

                <Card bodyClassName="p-5 sm:p-8">
                    <DeleteUserForm className="max-w-xl" />
                </Card>
            </div>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;
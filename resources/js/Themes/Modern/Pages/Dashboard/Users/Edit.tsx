import { usePage } from '@inertiajs/react';
import type { UserEntity } from '@/Types';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import UserEditor from '@/Themes/Modern/Components/Users/UserEditor';

export default function Edit() {
    const { user } = usePage<{ user: UserEntity }>().props;

    return <UserEditor user={user} />;
}

Edit.layout = (page) => <DashboardLayout children={page} />;

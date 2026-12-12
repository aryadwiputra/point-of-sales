import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import UserEditor from '@/Themes/Modern/Components/Users/UserEditor';

export default function Create() {
    return <UserEditor user={null} />;
}

Create.layout = (page) => <DashboardLayout children={page} />;

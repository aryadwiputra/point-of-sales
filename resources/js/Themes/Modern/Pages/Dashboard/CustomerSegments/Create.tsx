import type { ComponentProps } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import Form from '@/Themes/Modern/Pages/Dashboard/CustomerSegments/Form';

export default function Create(props: ComponentProps<typeof Form>) {
    return <Form {...props} mode="create" />;
}

Create.layout = (page) => <DashboardLayout children={page} />;

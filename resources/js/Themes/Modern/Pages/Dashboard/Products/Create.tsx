import type { ComponentProps, ReactNode } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import ProductEditor from '@/Themes/Modern/Components/Products/ProductEditor';

export default function Create(props: ComponentProps<typeof ProductEditor>) {
    return <ProductEditor {...props} mode="create" />;
}

Create.layout = (page: ReactNode) => <DashboardLayout>{page}</DashboardLayout>;

import type { ComponentProps, ReactNode } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import ProductEditor from '@/Themes/Modern/Components/Products/ProductEditor';

export default function Edit(props: ComponentProps<typeof ProductEditor>) {
    return <ProductEditor {...props} mode="edit" />;
}

Edit.layout = (page: ReactNode) => <DashboardLayout>{page}</DashboardLayout>;

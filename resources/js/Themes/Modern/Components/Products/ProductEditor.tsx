import type { ComponentProps } from 'react';
import { Head, Link } from '@inertiajs/react';
import { IconArrowLeft } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import ProductForm from '@/Components/Products/ProductForm';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';

export default function ProductEditor(props: ComponentProps<typeof ProductForm>) {
    const { t } = useTranslation();
    const isEdit = props.mode === 'edit';
    const title = isEdit ? t('products.editProduct') : t('products.createTitle');

    return (
        <>
            <Head title={title} />
            <div className="mb-6 space-y-3">
                <Link href={route('products.index')} className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]">
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('products.backToProducts')}
                </Link>
                <PageHeader title={title} description={isEdit ? props.product?.title : undefined} />
            </div>
            <div className="modern-legacy"><ProductForm {...props} /></div>
        </>
    );
}

import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, useForm, usePage, Link } from '@inertiajs/react';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { IconDeviceFloppy, IconArrowLeft, IconPhoto } from '@tabler/icons-react';

export default function Edit({ category }) {
    const { errors } = usePage().props;
    const { t } = useTranslation();

    const { data, setData, post, processing } = useForm({
        id: category.id,
        name: category.name,
        description: category.description,
        image: '',
        _method: 'PUT',
    });

    const [imagePreview, setImagePreview] = useState(category.image || null);

    const handleImageChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            setData('image', file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const submit = (event) => {
        event.preventDefault();
        post(route('categories.update', category.id), {
            onSuccess: () => toast.success(t('categories.updated')),
            onError: () => toast.error(t('categories.updateFailed')),
        });
    };

    return (
        <>
            <Head title={t('categories.editCategory')} />

            <div className="mb-6">
                <Link
                    href={route('categories.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('categories.back')}
                </Link>
                <PageHeader title={t('categories.editCategory')} description={category.name} />
            </div>

            <form onSubmit={submit}>
                <div className="max-w-2xl">
                    <Card bodyClassName="p-6">
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--m-text)]">
                                    <IconPhoto size={16} aria-hidden="true" />
                                    {t('common.labels.image')}
                                </h3>
                                <div className="mb-3 flex aspect-video items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[var(--m-border-strong)] bg-[var(--m-surface-muted)]">
                                    {imagePreview ? (
                                        <img src={imagePreview} alt={t('common.labels.preview')} className="h-full w-full object-cover" />
                                    ) : (
                                        <IconPhoto size={32} className="text-[var(--m-faint)]" />
                                    )}
                                </div>
                                <Field label={t('common.buttons.uploadImage')} error={errors.image}>
                                    <Input type="file" onChange={handleImageChange} accept="image/*" />
                                </Field>
                            </div>

                            <div className="space-y-4">
                                <Field label={t('categories.categoryName')} error={errors.name}>
                                    <Input
                                        type="text"
                                        placeholder={t('categories.namePlaceholder')}
                                        onChange={(event) => setData('name', event.target.value)}
                                        value={data.name}
                                    />
                                </Field>
                                <Field label={t('categories.descriptionOptional')} error={errors.description}>
                                    <Textarea
                                        placeholder={t('categories.descriptionPlaceholder')}
                                        onChange={(event) => setData('description', event.target.value)}
                                        value={data.description}
                                        rows={4}
                                    />
                                </Field>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3 border-t border-[var(--m-border)] pt-6">
                            <Link href={route('categories.index')} className={buttonStyles({ variant: 'secondary' })}>
                                {t('common.buttons.cancel')}
                            </Link>
                            <Button type="submit" disabled={processing} loading={processing}>
                                <IconDeviceFloppy size={18} aria-hidden="true" />
                                {processing ? t('common.buttons.saving') : t('common.buttons.saveChanges')}
                            </Button>
                        </div>
                    </Card>
                </div>
            </form>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;
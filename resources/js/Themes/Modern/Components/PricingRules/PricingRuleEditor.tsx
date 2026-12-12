import type { ComponentProps } from 'react';
import { Head, Link } from '@inertiajs/react';
import { IconArrowLeft } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import PricingRuleForm from '@/Components/PricingRules/PricingRuleForm';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';

export default function PricingRuleEditor(props: ComponentProps<typeof PricingRuleForm>) {
    const { t } = useTranslation();
    const isEdit = props.mode === 'edit';
    const title = isEdit ? t('pricingRules.editTitle') : t('pricingRules.createTitle');

    return (
        <>
            <Head title={title} />
            <div className="mb-6 space-y-3">
                <Link
                    href={route('pricing-rules.index')}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('pricingRules.backToPromos')}
                </Link>
                <PageHeader title={title} description={t('pricingRules.formSubtitle')} />
            </div>
            <div className="modern-legacy">
                <PricingRuleForm {...props} />
            </div>
        </>
    );
}

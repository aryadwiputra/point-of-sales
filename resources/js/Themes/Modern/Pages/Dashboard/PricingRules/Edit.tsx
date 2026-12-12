import type { ComponentProps } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PricingRuleEditor from '@/Themes/Modern/Components/PricingRules/PricingRuleEditor';

export default function Edit(props: ComponentProps<typeof PricingRuleEditor>) {
    return <PricingRuleEditor {...props} mode="edit" />;
}

Edit.layout = (page) => <DashboardLayout children={page} />;

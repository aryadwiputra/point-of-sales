import type { ComponentProps } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PricingRuleEditor from '@/Themes/Modern/Components/PricingRules/PricingRuleEditor';

export default function Create(props: ComponentProps<typeof PricingRuleEditor>) {
    return <PricingRuleEditor {...props} mode="create" />;
}

Create.layout = (page) => <DashboardLayout children={page} />;

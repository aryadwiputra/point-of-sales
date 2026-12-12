import DashboardLayout from "@/Layouts/DashboardLayout";
import PricingRuleForm from "@/Components/PricingRules/PricingRuleForm";

export default function Create(props) {
    return <PricingRuleForm {...props} mode="create" />;
}

Create.layout = (page) => <DashboardLayout children={page} />;

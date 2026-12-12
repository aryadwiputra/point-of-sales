import DashboardLayout from "@/Layouts/DashboardLayout";
import PricingRuleForm from "@/Components/PricingRules/PricingRuleForm";

export default function Edit(props) {
    return <PricingRuleForm {...props} mode="edit" />;
}

Edit.layout = (page) => <DashboardLayout children={page} />;

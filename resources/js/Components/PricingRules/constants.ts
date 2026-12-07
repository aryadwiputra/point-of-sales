export const targetOptions = [
    { value: "all", key: "pricingRules.allProducts" },
    { value: "product", key: "pricingRules.targetProduct" },
    { value: "category", key: "pricingRules.targetCategory" },
];

export const customerScopeOptions = [
    { value: "all", key: "pricingRules.allCustomers" },
    { value: "walk_in", key: "pricingRules.walkInScope" },
    { value: "registered", key: "pricingRules.registeredScope" },
    { value: "member", key: "pricingRules.memberScope" },
];

export const discountTypeOptions = [
    { value: "percentage", key: "common.labels.percentage" },
    { value: "fixed_amount", key: "common.labels.fixedAmount" },
    { value: "fixed_price", key: "pricingRules.finalPrice" },
];

export const KIND_KEYS: Record<string, string> = {
    standard_discount: "pricingRules.kindStandard",
    qty_break: "pricingRules.kindWholesale",
    bundle_price: "pricingRules.kindBundle",
    buy_x_get_y: "pricingRules.kindBxgy",
};

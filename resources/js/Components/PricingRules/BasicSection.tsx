import Card from "@/Components/UI/Card";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import Select from "@/Components/UI/Select";
import { KIND_KEYS, customerScopeOptions, targetOptions } from "./constants";
import { useTranslation } from "react-i18next";

export default function BasicSection({
    data,
    setData,
    errors,
    products,
    categories,
    tierOptions,
    kindOptions,
}) {
    const { t } = useTranslation();
    return (
        <>
            <Card
                title={t("pricingRules.ruleInfo")}
                description={t("pricingRules.ruleInfoDesc")}
            >
                <div className="grid gap-4 md:grid-cols-2">
                    <Field label={t("pricingRules.ruleName")} error={errors.name}>
                        <Input
                            type="text"
                            value={data.name}
                            onChange={(event) =>
                                setData("name", event.target.value)
                            }
                        />
                    </Field>
                    <Field label={t("pricingRules.ruleKind")} error={errors.kind}>
                        <Select
                            value={data.kind}
                            onChange={(event) =>
                                setData("kind", event.target.value)
                            }
                        >
                            {kindOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {t(KIND_KEYS[option.value] ?? "pricingRules.kindStandard")}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label={t("pricingRules.priority")}>
                        <Input
                            type="number"
                            min="0"
                            value={data.priority}
                            onChange={(event) =>
                                setData("priority", event.target.value)
                            }
                        />
                    </Field>
                    <Field label={t("pricingRules.qtyPreview")}>
                        <Input
                            type="number"
                            min="1"
                            value={data.preview_quantity_multiplier}
                            onChange={(event) =>
                                setData(
                                    "preview_quantity_multiplier",
                                    event.target.value
                                )
                            }
                        />
                    </Field>
                </div>
            </Card>

            <Card
                title={t("pricingRules.targetScope")}
                description={t("pricingRules.targetScopeDesc")}
            >
                <div className="grid gap-4 md:grid-cols-2">
                    <Field label={t("pricingRules.targetRule")}>
                        <Select
                            value={data.target_type}
                            onChange={(event) =>
                                setData("target_type", event.target.value)
                            }
                        >
                            {targetOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {t(option.key)}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label={t("pricingRules.customerScope")}>
                        <Select
                            value={data.customer_scope}
                            onChange={(event) =>
                                setData("customer_scope", event.target.value)
                            }
                        >
                            {customerScopeOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {t(option.key)}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    {data.target_type === "product" && (
                        <Field
                            label={t("products.title")}
                            error={errors.product_id}
                            className="md:col-span-2"
                        >
                            <Select
                                value={data.product_id}
                                onChange={(event) =>
                                    setData("product_id", event.target.value)
                                }
                            >
                                <option value="">{t("pricingRules.selectProduct")}</option>
                                {products.map((product) => (
                                    <option key={product.id} value={product.id}>
                                        {product.title}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}
                    {data.target_type === "category" && (
                        <Field
                            label={t("common.labels.category")}
                            error={errors.category_id}
                            className="md:col-span-2"
                        >
                            <Select
                                value={data.category_id}
                                onChange={(event) =>
                                    setData("category_id", event.target.value)
                                }
                            >
                                <option value="">{t("pricingRules.selectCategory")}</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}
                    {data.customer_scope === "member" && (
                        <div className="md:col-span-2">
                            <Label id="member-tiers-label" className="mb-2 dark:text-slate-300">
                                Tier Member yang Berhak
                            </Label>
                            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-labelledby="member-tiers-label">
                                {tierOptions.map((tier) => {
                                    const checked = data.eligible_loyalty_tiers.includes(
                                        tier.value
                                    );

                                    return (
                                        <label
                                            key={tier.value}
                                            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onChange={(event) => {
                                                    const next = event.target.checked
                                                        ? [
                                                              ...data.eligible_loyalty_tiers,
                                                              tier.value,
                                                          ]
                                                        : data.eligible_loyalty_tiers.filter(
                                                              (value) =>
                                                                  value !== tier.value
                                                          );

                                                    setData(
                                                        "eligible_loyalty_tiers",
                                                        next
                                                    );
                                                }}
                                            />
                                            {tier.label}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </Card>
        </>
    );
}
import Card from "@/Components/UI/Card";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import FormButton, { IconButton } from "@/Components/UI/Button";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function BuyGetSection({
    data,
    updateArrayRow,
    addRow,
    removeRow,
    products,
}) {
    const { t } = useTranslation();
    if (data.kind !== "buy_x_get_y") {
        return null;
    }

    return (
        <Card
            title={t("pricingRules.buyGet")}
            description={t("pricingRules.buyGetDesc")}
        >
            <div className="space-y-3">
                {data.buy_get_items.map((row, index) => (
                    <div
                        key={`buy-get-item-${index}`}
                        className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[160px_1fr_140px_48px] dark:border-slate-700 dark:bg-slate-800"
                    >
                        <Select
                            value={row.role}
                            onChange={(event) =>
                                updateArrayRow(
                                    "buy_get_items",
                                    index,
                                    "role",
                                    event.target.value
                                )
                            }
                            aria-label={t("pricingRules.itemRoleAria")}
                        >
                            <option value="buy">{t("pricingRules.buy")}</option>
                            <option value="get">{t("pricingRules.get")}</option>
                        </Select>
                        <Select
                            value={row.product_id}
                            onChange={(event) =>
                                updateArrayRow(
                                    "buy_get_items",
                                    index,
                                    "product_id",
                                    event.target.value
                                )
                            }
                            aria-label={t("pricingRules.buyGetProductAria")}
                        >
                            <option value="">{t("pricingRules.selectProduct")}</option>
                            {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.title}
                                </option>
                            ))}
                        </Select>
                        <Input
                            type="number"
                            min="1"
                            value={row.quantity}
                            onChange={(event) =>
                                updateArrayRow(
                                    "buy_get_items",
                                    index,
                                    "quantity",
                                    event.target.value
                                )
                            }
                            aria-label={t("pricingRules.buyGetQtyAria")}
                        />
                        <IconButton
                            label={t("pricingRules.removeBuyGetItem")}
                            variant="secondary"
                            onClick={() => removeRow("buy_get_items", index)}
                            className="h-11 w-11 border-danger-200 bg-danger-50 text-danger-600 dark:border-danger-900/50 dark:bg-danger-950/40 dark:text-danger-300"
                        >
                            <IconTrash size={16} />
                        </IconButton>
                    </div>
                ))}
                <FormButton
                    variant="secondary"
                    onClick={() =>
                        addRow("buy_get_items", {
                            product_id: "",
                            role: "buy",
                            quantity: "1",
                            sort_order: String(data.buy_get_items.length),
                        })
                    }
                >
                    <IconPlus size={16} />{t("pricingRules.addBuyGetItem")}</FormButton>
            </div>
        </Card>
    );
}
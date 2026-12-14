import Button, { IconButton } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Radio from "@/Components/UI/Radio";
import { IconPlus, IconTrash } from "@tabler/icons-react";

export default function BranchesStep({
    data,
    errors,
    addBranch,
    removeBranch,
    updateBranch,
    setData,
    t,
}) {
    const isMulti = data.branch_mode === "multi";

    return (
        <>
            <p className="text-sm text-slate-600 dark:text-slate-300">
                {t("setup.branches.hint")}
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
                <label
                    className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition ${
                        !isMulti
                            ? "border-primary-500 bg-primary-50 dark:bg-primary-950/40"
                            : "border-slate-200 dark:border-slate-700"
                    }`}
                >
                    <Radio
                        type="radio"
                        name="branch_mode"
                        checked={!isMulti}
                        onChange={() => setData("branch_mode", "single")}
                        className="mt-0.5"
                    />
                    <span>
                        <span className="font-medium text-slate-900 dark:text-white">
                            {t("setup.branches.modeSingle")}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                            {t("setup.branches.modeSingleHint")}
                        </span>
                    </span>
                </label>
                <label
                    className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition ${
                        isMulti
                            ? "border-primary-500 bg-primary-50 dark:bg-primary-950/40"
                            : "border-slate-200 dark:border-slate-700"
                    }`}
                >
                    <Radio
                        type="radio"
                        name="branch_mode"
                        checked={isMulti}
                        onChange={() => setData("branch_mode", "multi")}
                        className="mt-0.5"
                    />
                    <span>
                        <span className="font-medium text-slate-900 dark:text-white">
                            {t("setup.branches.modeMulti")}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                            {t("setup.branches.modeMultiHint")}
                        </span>
                    </span>
                </label>
            </div>

            {isMulti ? (
                <>
                    <div className="space-4">
                        {data.branches.map((branch, index) => (
                            <div
                                key={index}
                                className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {t("setup.branches.label", {
                                            index: index + 1,
                                        })}
                                    </span>
                                    {data.branches.length > 1 && (
                                        <IconButton
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            label={t(
                                                "setup.branches.remove",
                                            )}
                                            onClick={() => removeBranch(index)}
                                            className="text-slate-400 hover:text-danger-500"
                                        >
                                            <IconTrash size={16} />
                                        </IconButton>
                                    )}
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <Field
                                        label={t("setup.branches.outletCode")}
                                        error={
                                            errors[
                                                `branches.${index}.outlet_code`
                                            ]
                                        }
                                        required
                                    >
                                        <Input
                                            type="text"
                                            value={branch.outlet_code}
                                            onChange={(e) =>
                                                updateBranch(
                                                    index,
                                                    "outlet_code",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "setup.branches.outletCodePlaceholder",
                                            )}
                                        />
                                    </Field>
                                    <Field
                                        label={t("setup.branches.outletName")}
                                        error={
                                            errors[
                                                `branches.${index}.outlet_name`
                                            ]
                                        }
                                        required
                                    >
                                        <Input
                                            type="text"
                                            value={branch.outlet_name}
                                            onChange={(e) =>
                                                updateBranch(
                                                    index,
                                                    "outlet_name",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "setup.branches.outletNamePlaceholder",
                                            )}
                                        />
                                    </Field>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <Field
                                        label={t(
                                            "setup.branches.warehouseCode",
                                        )}
                                        error={
                                            errors[
                                                `branches.${index}.warehouse_code`
                                            ]
                                        }
                                        required
                                    >
                                        <Input
                                            type="text"
                                            value={branch.warehouse_code}
                                            onChange={(e) =>
                                                updateBranch(
                                                    index,
                                                    "warehouse_code",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "setup.branches.warehouseCodePlaceholder",
                                            )}
                                        />
                                    </Field>
                                    <Field
                                        label={t(
                                            "setup.branches.warehouseName",
                                        )}
                                        error={
                                            errors[
                                                `branches.${index}.warehouse_name`
                                            ]
                                        }
                                        required
                                    >
                                        <Input
                                            type="text"
                                            value={branch.warehouse_name}
                                            onChange={(e) =>
                                                updateBranch(
                                                    index,
                                                    "warehouse_name",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "setup.branches.warehouseNamePlaceholder",
                                            )}
                                        />
                                    </Field>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <Field label={t("setup.branches.address")}>
                                        <Input
                                            type="text"
                                            value={branch.address}
                                            onChange={(e) =>
                                                updateBranch(
                                                    index,
                                                    "address",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field label={t("setup.branches.phone")}>
                                        <Input
                                            type="text"
                                            value={branch.phone}
                                            onChange={(e) =>
                                                updateBranch(
                                                    index,
                                                    "phone",
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                                <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                                    <Checkbox
                                        checked={Boolean(branch.sales_enabled)}
                                        onChange={(e) =>
                                            updateBranch(
                                                index,
                                                "sales_enabled",
                                                e.target.checked,
                                            )
                                        }
                                    />
                                    <span>
                                        {t("setup.branches.salesEnabled")}
                                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                "setup.branches.salesEnabledHint",
                                            )}
                                        </span>
                                    </span>
                                </label>
                            </div>
                        ))}
                    </div>
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={addBranch}
                        className="rounded-xl border-dashed border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 hover:border-primary-400"
                    >
                        <IconPlus size={16} />
                        {t("setup.branches.add")}
                    </Button>
                </>
            ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t("setup.branches.singleHint")}
                </p>
            )}
        </>
    );
}
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "@/Components/UI/Button";
import Radio from "@/Components/UI/Radio";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Modal from "@/Components/UI/Modal";
import Textarea from "@/Components/UI/Textarea";
import { formatCurrency } from "@/Utils/format";

const groupsFor = (product) => product?.modifier_groups || [];

export default function ModifierModal({
    show,
    product,
    unit,
    initialModifierIds = [],
    initialNote = null,
    onClose,
    onConfirm,
}) {
    const { t } = useTranslation();
    const groups = useMemo(() => groupsFor(product), [product]);
    const [selected, setSelected] = useState<Record<string, number[]>>({});
    const [note, setNote] = useState("");

    useEffect(() => {
        if (!show || !product) return;

        const initial = {};
        const preselected = initialModifierIds || [];

        groups.forEach((group) => {
            const options = group.options ?? group.modifiers ?? [];
            const provided = preselected.filter((id) =>
                options.some((option) => option.id === id)
            );

            if (provided.length > 0) {
                initial[group.id] =
                    group.selection_type === "single"
                        ? provided.slice(0, 1)
                        : provided;
                return;
            }

            const defaults = options
                .filter((option) => option.is_default)
                .map((option) => option.id);
            initial[group.id] = defaults.slice(
                0,
                group.selection_type === "single" ? 1 : options.length
            );
        });

        setSelected(initial);
        setNote(initialNote || "");
    }, [show, product, groups, initialModifierIds, initialNote]);

    if (!show || !product) return null;

    const basePrice = Number(unit?.sell_price ?? product.sell_price ?? 0);
    const selectedIds = Object.values(selected).flat();
    const delta = selectedIds.reduce((total, id) => {
        const option = groups
            .flatMap((group) => group.options ?? group.modifiers ?? [])
            .find((candidate) => candidate.id === id);

        return total + Number(option?.price_delta || 0);
    }, 0);

    const isValid = groups.every((group) => {
        const count = (selected[group.id] || []).length;
        const min = Number(group.min_select || 0);
        const max = group.selection_type === "single" ? 1 : group.max_select;

        return count >= min && (max === null || max === undefined || count <= Number(max));
    });

    const toggle = (group, optionId) => {
        setSelected((current) => {
            const groupSelection = current[group.id] || [];

            if (group.selection_type === "single") {
                return { ...current, [group.id]: [optionId] };
            }

            const max = group.max_select === null ? null : Number(group.max_select);

            if (groupSelection.includes(optionId)) {
                return {
                    ...current,
                    [group.id]: groupSelection.filter((id) => id !== optionId),
                };
            }

            if (max !== null && groupSelection.length >= max) {
                return current;
            }

            return { ...current, [group.id]: [...groupSelection, optionId] };
        });
    };

    return (
        <Modal
            open={show}
            onClose={onClose}
            title={product.title}
            description={`${formatCurrency(basePrice)}${unit?.code ? ` · ${unit.code}` : ""}`}
            size="lg"
            footer={
                <div className="flex w-full items-center justify-between gap-3">
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Total</p>
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">
                            {formatCurrency(basePrice + delta)}
                        </p>
                    </div>
                    <Button
                        type="button"
                        disabled={!isValid}
                        onClick={() =>
                            onConfirm({
                                product,
                                unit,
                                modifierIds: selectedIds,
                                note: note.trim() === "" ? null : note.trim(),
                            })
                        }
                    >
                        Tambah ke Keranjang
                    </Button>
                </div>
            }
        >
            <div className="space-y-5">
                {groups.map((group) => {
                    const options = group.options ?? group.modifiers ?? [];
                    const max = group.selection_type === "single" ? 1 : group.max_select;

                    return (
                        <div
                            key={group.id}
                            role={group.selection_type === "single" ? "radiogroup" : "group"}
                            aria-labelledby={`modifier-group-${group.id}`}
                        >
                            <div className="flex items-center gap-2 mb-2">
                                <h3
                                    id={`modifier-group-${group.id}`}
                                    className="text-sm font-semibold text-slate-800 dark:text-slate-200"
                                >
                                    {group.name}
                                </h3>
                                {Number(group.min_select) > 0 && (
                                    <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-danger-100 text-danger-700 dark:bg-danger-900/50 dark:text-danger-300">
                                        Wajib
                                    </span>
                                )}
                                {group.selection_type === "multiple" && max ? (
                                    <span className="text-xs text-slate-400">
                                        maks {max}
                                    </span>
                                ) : null}
                            </div>

                            <div className="space-y-2">
                                {options.map((option) => {
                                    const checked = (selected[group.id] || []).includes(option.id);
                                    const atLimit =
                                        group.selection_type === "multiple" &&
                                        max !== null &&
                                        max !== undefined &&
                                        (selected[group.id] || []).length >= Number(max) &&
                                        !checked;

                                    return (
                                        <label
                                            key={option.id}
                                            className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 cursor-pointer ${
                                                checked
                                                    ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                                                    : "border-slate-200 dark:border-slate-800"
                                            } ${atLimit ? "opacity-50 cursor-not-allowed" : ""}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                {group.selection_type === "single" ? (
                                                    <Radio
                                                        aria-label={option.name}
                                                        name={`group-${group.id}`}
                                                        checked={checked}
                                                        disabled={atLimit}
                                                        onChange={() => toggle(group, option.id)}
                                                        className="w-4 h-4 text-primary-500 focus:ring-primary-500"
                                                    />
                                                ) : (
                                                    <Checkbox
                                                        checked={checked}
                                                        disabled={atLimit}
                                                        onChange={() => toggle(group, option.id)}
                                                    />
                                                )}
                                                <span className="text-sm text-slate-800 dark:text-slate-200">
                                                    {option.name}
                                                </span>
                                            </span>
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {Number(option.price_delta) === 0
                                                    ? ""
                                                    : `${Number(option.price_delta) > 0 ? "+" : "-"}${formatCurrency(Math.abs(Number(option.price_delta)))}`}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}

                <Field label={t("common.labels.note")}>
                    <Textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        rows={2}
                        maxLength={255}
                        placeholder={t("transactions.noteExample")}
                    />
                </Field>
            </div>
        </Modal>
    );
}

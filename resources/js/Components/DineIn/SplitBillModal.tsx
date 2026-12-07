import { useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import toast from "react-hot-toast";
import { formatCurrency } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function SplitBillModal({ show, bill, onClose }) {
    const { t } = useTranslation();
    const [selected, setSelected] = useState([]);
    const items = useMemo(
        () => (bill?.items ?? []).filter((item) => !item.voided_at),
        [bill]
    );

    const toggle = (itemId) => {
        setSelected((current) =>
            current.includes(itemId)
                ? current.filter((id) => id !== itemId)
                : [...current, itemId]
        );
    };

    const total = items
        .filter((item) => selected.includes(item.id))
        .reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);

    const submit = () => {
        if (selected.length === 0) {
            toast.error(t("dineIn.selectAtLeastOne"));
            return;
        }

        router.post(
            route("dine-bills.split", bill.id),
            { item_ids: selected },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(t("dineIn.billSplit"));
                    setSelected([]);
                    onClose();
                },
                onError: () => toast.error(t("dineIn.billSplitFailed")),
            }
        );
    };

    return (
        <Modal open={show} onClose={onClose} title={`Split Bill ${bill?.sequence ?? ""}`} size="lg">
            <div className="space-y-2">
                {items.map((item) => (
                    <label
                        key={item.id}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                    >
                        <span className="flex items-center gap-3">
                            <Checkbox
                                checked={selected.includes(item.id)}
                                onChange={() => toggle(item.id)}
                            />
                            <span>
                                <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                                    {item.product?.title ?? t("products.title")}
                                </span>
                                <span className="block text-xs text-slate-500 dark:text-slate-400">
                                    {item.qty} × {formatCurrency(item.price)}
                                </span>
                            </span>
                        </span>
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {formatCurrency(Number(item.price) * Number(item.qty))}
                        </span>
                    </label>
                ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                <span className="text-sm text-slate-500 dark:text-slate-400">{t("dineIn.selectedTotal")}</span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">{formatCurrency(total)}</span>
            </div>

            <div className="mt-4 flex justify-end gap-3">
                <Button variant="secondary" onClick={onClose}>{t("common.buttons.cancel")}</Button>
                <Button onClick={submit}>{t("dineIn.splitAction")}</Button>
            </div>
        </Modal>
    );
}
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import { IconKeyboard } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function PosShortcutModal({ open, onClose }) {
    const { t } = useTranslation();
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={
                <span className="flex items-center gap-2">
                    <IconKeyboard size={24} />
                    {t("transactions.keyboardShortcuts")}
                </span>
            }
            size="sm"
            footer={
                <Button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 !h-auto !rounded-xl font-medium"
                >
                    {t("common.buttons.close")}
                </Button>
            }
        >
            <div className="space-y-3">
                {[
                    ["F1", t("transactions.shortcutNumpad")],
                    ["F2", t("transactions.shortcutComplete")],
                    ["F3", t("transactions.shortcutToggle")],
                    ["F4", t("transactions.shortcutHelp")],
                    ["Esc", t("transactions.shortcutClose")],
                ].map(([key, desc]) => (
                    <div
                        key={key}
                        className="flex items-center justify-between"
                    >
                        <span className="text-slate-600 dark:text-slate-400">
                            {desc}
                        </span>
                        <kbd className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded text-sm font-mono font-bold text-slate-700 dark:text-slate-300">
                            {key}
                        </kbd>
                    </div>
                ))}
            </div>
        </Modal>
    );
}
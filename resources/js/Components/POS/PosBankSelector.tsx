import Button from "@/Components/UI/Button";
import Label from "@/Components/UI/Label";
import { useTranslation } from "react-i18next";
import { IconBuildingBank } from "@tabler/icons-react";

export default function PosBankSelector({
    bankAccounts,
    selectedBankAccount,
    onSelect,
}) {
    const { t } = useTranslation();
    return (
        <div>
            <Label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                {t("transactions.targetAccount")}
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {bankAccounts.map((bank) => {
                    const isActive =
                        selectedBankAccount?.id ===
                        bank.id;
                    return (
                        <Button
                            key={bank.id}
                            type="button"
                            variant="ghost"
                            onClick={() => onSelect(bank)}
                            className={`p-3 !h-auto !rounded-lg !justify-start border-2 transition-colors flex items-center gap-3 text-left ${
                                isActive
                                    ? "!border-primary-500 bg-primary-50 dark:bg-primary-950/30"
                                    : "border-slate-200 dark:border-slate-700 hover:border-primary-200 dark:hover:border-primary-800"
                            }`}
                        >
                            <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden">
                                {bank.logo_url ? (
                                    <img
                                        src={
                                            bank.logo_url
                                        }
                                        alt={
                                            bank.bank_name
                                        }
                                        className="max-w-full max-h-full object-contain"
                                    />
                                ) : (
                                    <IconBuildingBank
                                        size={18}
                                        className="text-slate-500"
                                    />
                                )}
                            </div>
                            <div className="flex-1">
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                    {
                                        bank.bank_name
                                    }
                                </p>
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    {
                                        bank.account_number
                                    }
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-500">
                                    a.n.{" "}
                                    {
                                        bank.account_name
                                    }
                                </p>
                            </div>
                            {isActive && (
                                <span className="text-[11px] font-semibold text-primary-600">
                                    Dipilih
                                </span>
                            )}
                        </Button>
                    );
                })}
            </div>
        </div>
    );
}
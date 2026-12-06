import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/Utils/format";

export default function PosPricingAdjustments({
    promoDiscount,
    selectedCustomer,
    activePricingPreview,
    redeemPointsInput,
    setRedeemPointsInput,
    selectedVoucherId,
    setSelectedVoucherId,
}) {
    const { t } = useTranslation();
    return (
        <>
            {promoDiscount > 0 && (
                <div className="rounded-xl border border-success-200 bg-success-50 p-3 dark:border-success-900/40 dark:bg-success-950/20">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-sm font-semibold text-success-700 dark:text-success-300">
                                Promo otomatis aktif
                            </p>
                            <p className="text-xs text-success-600/80 dark:text-success-400/80">
                                Harga item sudah disesuaikan berdasarkan rule promo yang berlaku.
                            </p>
                        </div>
                        <span className="text-sm font-bold text-success-700 dark:text-success-300">
                            -{formatCurrency(promoDiscount)}
                        </span>
                    </div>
                </div>
            )}

            {selectedCustomer?.is_loyalty_member && (
                <div className="rounded-xl border border-primary-200 bg-primary-50 p-3 dark:border-primary-900/40 dark:bg-primary-950/20">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                                Loyalty Member
                            </p>
                            <p className="text-xs text-primary-600/80 dark:text-primary-400/80">
                                Tier {selectedCustomer.loyalty_tier} | saldo{" "}
                                {activePricingPreview?.summary
                                    ?.available_loyalty_points ??
                                    0}{" "}
                                poin
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {selectedCustomer?.is_loyalty_member && (
                <Field label={t("transactions.redeemPoints")}>
                    <Input
                        type="text"
                        inputMode="numeric"
                        value={redeemPointsInput}
                        onChange={(e) =>
                            setRedeemPointsInput(
                                e.target.value.replace(
                                    /[^\d]/g,
                                    ""
                                )
                            )
                        }
                        placeholder={`Maks ${
                            activePricingPreview?.summary
                                ?.available_loyalty_points ?? 0
                        } poin`}
                        className="w-full h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                    />
                </Field>
            )}

            {selectedCustomer?.is_loyalty_member &&
                (activePricingPreview?.eligible_vouchers || [])
                    .length > 0 && (
                    <Field label={t("transactions.voucherCustomer")}>
                        <Select
                            value={selectedVoucherId}
                            onChange={(e) =>
                                setSelectedVoucherId(
                                    e.target.value
                                )
                            }
                            className="h-10 w-full"
                        >
                            <option value="">
                                Tanpa voucher
                            </option>
                            {(
                                activePricingPreview?.eligible_vouchers ||
                                []
                            ).map((voucher) => (
                                <option
                                    key={voucher.id}
                                    value={voucher.id}
                                >
                                    {voucher.code} -{" "}
                                    {voucher.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                )}
        </>
    );
}
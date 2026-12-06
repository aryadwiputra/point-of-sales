import DashboardLayout from "@/Layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { Head, useForm } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Fieldset from "@/Components/UI/Fieldset";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Repeater from "@/Components/UI/Repeater";
import Switch from "@/Components/UI/Switch";
import { IconDeviceFloppy, IconGift, IconMedal } from "@tabler/icons-react";
import toast from "react-hot-toast";

type LoyaltyTier = { key: string; label: string; minimum_total_spent?: number };
type LoyaltySettings = {
    enable_earn: boolean;
    enable_redeem: boolean;
    earn_rate_amount: number;
    redeem_point_value: number;
    tiers: LoyaltyTier[];
};

export default function Loyalty({ settings }: { settings: LoyaltySettings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        enable_earn: Boolean(settings.enable_earn),
        enable_redeem: Boolean(settings.enable_redeem),
        earn_rate_amount: String(settings.earn_rate_amount ?? 0),
        redeem_point_value: String(settings.redeem_point_value ?? 0),
        tiers: settings.tiers.reduce((accumulator, tier) => {
            accumulator[tier.key] = String(tier.minimum_total_spent ?? 0);
            return accumulator;
        }, {}),
    });

    const submit = (event) => {
        event.preventDefault();
        post(route("settings.loyalty.update"), {
            preserveScroll: true,
            onSuccess: () => toast.success("Pengaturan loyalty disimpan"),
            onError: () => toast.error("Gagal menyimpan pengaturan loyalty"),
        });
    };

    return (
        <>
            <Head title="Pengaturan Loyalty" />

            <div className="space-y-6">
                <PageHeader
                    title="Loyalty Settings"
                    description="Atur earn rate, redeem value, dan threshold tier member."
                />

                <form
                    onSubmit={submit}
                    className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                    <div className="grid gap-6 lg:grid-cols-2">
                        <section className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                    <IconGift size={22} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                        Earn & Redeem
                                    </h2>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Kontrol perolehan dan penggunaan poin.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                                    <Switch
                                        checked={data.enable_earn}
                                        onChange={(event) =>
                                            setData("enable_earn", event.target.checked)
                                        }
                                        label="Aktifkan earn points"
                                    />
                                </div>
                                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                                    <Switch
                                        checked={data.enable_redeem}
                                        onChange={(event) =>
                                            setData(
                                                "enable_redeem",
                                                event.target.checked
                                            )
                                        }
                                        label="Aktifkan redeem points"
                                    />
                                </div>

                                <Field
                                    label="Nominal belanja untuk 1 poin"
                                    error={errors.earn_rate_amount}
                                >
                                    <Input
                                        type="number"
                                        min="1"
                                        value={data.earn_rate_amount}
                                        onChange={(event) =>
                                            setData(
                                                "earn_rate_amount",
                                                event.target.value
                                            )
                                        }
                                        className="h-11"
                                    />
                                </Field>

                                <Field
                                    label="Nilai rupiah per 1 poin redeem"
                                    error={errors.redeem_point_value}
                                >
                                    <Input
                                        type="number"
                                        min="1"
                                        value={data.redeem_point_value}
                                        onChange={(event) =>
                                            setData(
                                                "redeem_point_value",
                                                event.target.value
                                            )
                                        }
                                        className="h-11"
                                    />
                                </Field>
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-100 text-warning-600 dark:bg-warning-950/40 dark:text-warning-300">
                                    <IconMedal size={22} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                        Threshold Tier
                                    </h2>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Threshold ini akan menentukan upgrade dan downgrade tier.
                                    </p>
                                </div>
                            </div>

                            <Fieldset error={errors.tiers}>
                                <Repeater
                                    items={settings.tiers}
                                    getKey={(tier) => tier.key}
                                    renderItem={(tier) => (
                                        <Field label={tier.label}>
                                            <Input
                                                type="number"
                                                min="0"
                                                value={data.tiers[tier.key] || ""}
                                                onChange={(event) =>
                                                    setData("tiers", {
                                                        ...data.tiers,
                                                        [tier.key]: event.target.value,
                                                    })
                                                }
                                                className="h-11"
                                            />
                                        </Field>
                                    )}
                                />
                            </Fieldset>
                        </section>
                    </div>

                    <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                        <Button type="submit" disabled={processing} loading={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing ? t("common.buttons.saving") : "Simpan Pengaturan"}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

Loyalty.layout = (page) => <DashboardLayout children={page} />;
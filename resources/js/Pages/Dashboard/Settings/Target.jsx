import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import toast from "react-hot-toast";
import { IconTarget, IconDeviceFloppy } from "@tabler/icons-react";

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    }).format(value);

export default function Target({ settings }) {
    const { data, setData, post, processing, errors } = useForm({
        monthly_sales_target: settings?.monthly_sales_target || "",
    });

    const submit = (e) => {
        e.preventDefault();
        post(route("settings.target.update"), {
            preserveScroll: true,
            onSuccess: () => toast.success("Target berhasil disimpan"),
            onError: () => toast.error("Gagal menyimpan target"),
        });
    };

    return (
        <>
            <Head title="Target Penjualan" />

            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Target Penjualan
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Atur target penjualan bulanan untuk bisnis Anda
                    </p>
                </div>

                {/* Form Card */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                    <form onSubmit={submit} className="space-y-6">
                        <div className="flex items-start gap-4">
                            <div className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/30">
                                <IconTarget
                                    size={24}
                                    className="text-primary-600 dark:text-primary-400"
                                />
                            </div>
                            <div className="flex-1">
                                <Field
                                    label="Target Penjualan Bulanan"
                                    error={errors.monthly_sales_target}
                                >
                                    <Input
                                        type="number"
                                        value={data.monthly_sales_target}
                                        onChange={(e) =>
                                            setData(
                                                "monthly_sales_target",
                                                e.target.value
                                            )
                                        }
                                        placeholder="Contoh: 50000000"
                                        className="h-12"
                                    />
                                </Field>
                                {data.monthly_sales_target > 0 && (
                                    <p className="mt-2 text-sm text-slate-500">
                                        Target:{" "}
                                        {formatCurrency(
                                            data.monthly_sales_target
                                        )}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                            <Button type="submit" disabled={processing} loading={processing}>
                                <IconDeviceFloppy size={18} />
                                {processing ? "Menyimpan..." : "Simpan Target"}
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Info */}
                <div className="bg-primary-50 dark:bg-primary-950/30 rounded-xl p-4 border border-primary-200 dark:border-primary-900">
                    <p className="text-sm text-primary-700 dark:text-primary-300">
                        <strong>Tip:</strong> Target penjualan akan ditampilkan
                        di Dashboard sebagai progress bar untuk memantau
                        pencapaian bulanan Anda.
                    </p>
                </div>
            </div>
        </>
    );
}

Target.layout = (page) => <DashboardLayout children={page} />;
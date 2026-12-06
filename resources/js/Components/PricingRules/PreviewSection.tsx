import Card from "@/Components/UI/Card";
import FormButton from "@/Components/UI/Button";
import { IconChartInfographic } from "@tabler/icons-react";

export default function PreviewSection({ previewState, previewGroups, onPreview }) {
    return (
        <Card
            title="Preview Draft"
            description="Simulasikan rule ini terhadap contoh produk sebelum disimpan."
        >
            <div className="mb-4 flex flex-wrap gap-3">
                <FormButton
                    variant="secondary"
                    onClick={onPreview}
                    className="border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-900/50 dark:bg-primary-950/40 dark:text-primary-300"
                >
                    <IconChartInfographic size={16} />
                    {previewState.loading
                        ? "Memuat preview..."
                        : "Jalankan Preview"}
                </FormButton>
            </div>

            {previewState.data && (
                <div className="space-y-4">
                    <div className="grid gap-3 md:grid-cols-3">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Base subtotal
                            </p>
                            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                                Rp {Number(previewState.data.summary.base_subtotal || 0).toLocaleString("id-ID")}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Promo discount
                            </p>
                            <p className="mt-1 text-lg font-semibold text-danger-600 dark:text-danger-300">
                                Rp {Number(previewState.data.summary.promo_discount_total || 0).toLocaleString("id-ID")}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                After promo
                            </p>
                            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                                Rp {Number(previewState.data.summary.subtotal_after_promo || 0).toLocaleString("id-ID")}
                            </p>
                        </div>
                    </div>

                    {previewGroups.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                                Applied Groups
                            </h3>
                            <div className="space-y-2">
                                {previewGroups.map((group) => (
                                    <div
                                        key={group.key}
                                        className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm dark:bg-slate-900"
                                    >
                                        <span className="font-medium text-slate-700 dark:text-slate-200">
                                            {group.label}
                                        </span>
                                        <span className="text-danger-600 dark:text-danger-300">
                                            -Rp {Number(group.discount_total || 0).toLocaleString("id-ID")}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </Card>
    );
}
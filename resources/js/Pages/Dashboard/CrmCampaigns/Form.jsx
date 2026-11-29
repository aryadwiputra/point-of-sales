import React from "react";
import { Head, useForm } from "@inertiajs/react";
import Button from "@/Components/Dashboard/Button";
import FormButton from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import FieldError from "@/Components/UI/FieldError";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import { IconArrowLeft, IconBroadcast, IconDeviceFloppy } from "@tabler/icons-react";

export default function Form({ mode = "create", campaign = null, audienceOptions }) {
    const isEdit = mode === "edit";
    const { data, setData, post, put, processing, errors } = useForm({
        name: campaign?.name ?? "",
        type: campaign?.type ?? "promo_broadcast",
        channel: campaign?.channel ?? "whatsapp_link",
        message_template: campaign?.message_template ?? "Halo {{name}}, ada promo spesial untuk Anda.",
        save_as_draft: true,
        audience_filters: {
            segment_ids: campaign?.audience_filters?.segment_ids ?? [],
            customer_type: campaign?.audience_filters?.customer_type ?? "all",
            receivable_status: campaign?.audience_filters?.receivable_status ?? "all",
            voucher_filter: campaign?.audience_filters?.voucher_filter ?? "all",
        },
    });

    const setAudienceFilter = (key, value) => {
        setData("audience_filters", { ...data.audience_filters, [key]: value });
    };

    const submit = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(route("crm-campaigns.update", campaign.id));
            return;
        }

        post(route("crm-campaigns.store"));
    };

    return (
        <>
            <Head title={isEdit ? "Edit CRM Campaign" : "Buat CRM Campaign"} />
            <div className="w-full">
                <div className="mb-6">
                    <Button
                        type="link"
                        href={route("crm-campaigns.index")}
                        icon={<IconArrowLeft size={18} />}
                        className="mb-3 border-none bg-transparent px-0 text-slate-500 shadow-none hover:bg-transparent hover:text-primary-600 dark:text-slate-400"
                        label="Kembali ke CRM campaigns"
                    />
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {isEdit ? "Edit CRM Campaign" : "Buat CRM Campaign"}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Bangun audience dari segment dan siapkan campaign WhatsApp/manual follow-up.
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                <IconBroadcast size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Informasi Campaign</h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Campaign disimpan sebagai draft dan dapat diproses menjadi audience nyata.</p>
                            </div>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Nama Campaign" error={errors.name}>
                                <Input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) => setData("name", event.target.value)}
                                />
                            </Field>
                            <Field label="Tipe Campaign" error={errors.type}>
                                <Select
                                    value={data.type}
                                    onChange={(event) => setData("type", event.target.value)}
                                >
                                    <option value="promo_broadcast">Promo Broadcast</option>
                                    <option value="due_date_reminder">Due Date Reminder</option>
                                    <option value="repeat_order_reminder">Repeat Order Reminder</option>
                                </Select>
                            </Field>
                            <Field label="Channel" error={errors.channel}>
                                <Select
                                    value={data.channel}
                                    onChange={(event) => setData("channel", event.target.value)}
                                >
                                    <option value="internal">Internal</option>
                                    <option value="whatsapp_link">WhatsApp Link</option>
                                </Select>
                            </Field>
                            <Field label="Simpan sebagai draft">
                                <Checkbox
                                    checked={data.save_as_draft}
                                    onChange={(event) => setData("save_as_draft", event.target.checked)}
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Audience Builder</h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="md:col-span-2">
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">Segment Customer</label>
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {audienceOptions.segment_options.map((segment) => {
                                        const checked = data.audience_filters.segment_ids.includes(segment.value);
                                        return (
                                            <label key={segment.value} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                                <Checkbox
                                                    checked={checked}
                                                    onChange={(event) => {
                                                        const nextValues = event.target.checked
                                                            ? [...data.audience_filters.segment_ids, segment.value]
                                                            : data.audience_filters.segment_ids.filter((value) => value !== segment.value);
                                                        setAudienceFilter("segment_ids", nextValues);
                                                    }}
                                                />
                                                <span>{segment.label}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                                <FieldError>{errors["audience_filters.segment_ids"]}</FieldError>
                            </div>

                            <Field
                                label="Customer Type"
                                error={errors["audience_filters.customer_type"]}
                            >
                                <Select
                                    value={data.audience_filters.customer_type}
                                    onChange={(event) => setAudienceFilter("customer_type", event.target.value)}
                                >
                                    {audienceOptions.customer_types.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </Select>
                            </Field>
                            <Field
                                label="Status Piutang"
                                error={errors["audience_filters.receivable_status"]}
                            >
                                <Select
                                    value={data.audience_filters.receivable_status}
                                    onChange={(event) => setAudienceFilter("receivable_status", event.target.value)}
                                >
                                    {audienceOptions.receivable_statuses.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </Select>
                            </Field>
                            <Field
                                label="Voucher Filter"
                                error={errors["audience_filters.voucher_filter"]}
                            >
                                <Select
                                    value={data.audience_filters.voucher_filter}
                                    onChange={(event) => setAudienceFilter("voucher_filter", event.target.value)}
                                >
                                    {audienceOptions.voucher_filters.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </Select>
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <Field label="Template Pesan" error={errors.message_template}>
                            <Textarea
                                rows="5"
                                value={data.message_template}
                                onChange={(event) => setData("message_template", event.target.value)}
                            />
                        </Field>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                        <Button
                            type="link"
                            href={route("crm-campaigns.index")}
                            className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            label="Batal"
                        />
                        <FormButton type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing ? "Menyimpan..." : "Simpan Campaign"}
                        </FormButton>
                    </div>
                </form>
            </div>
        </>
    );
}

import { Head, Link, useForm } from "@inertiajs/react";
import FormButton, { buttonStyles } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import FieldError from "@/Components/UI/FieldError";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import { IconArrowLeft, IconBroadcast, IconDeviceFloppy } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Form({ mode = "create", campaign = null, audienceOptions }) {
    const { t } = useTranslation();
    const isEdit = mode === "edit";
    const { data, setData, post, put, processing, errors } = useForm({
        name: campaign?.name ?? "",
        type: campaign?.type ?? "promo_broadcast",
        channel: campaign?.channel ?? "whatsapp_link",
        message_template: campaign?.message_template ?? t("campaigns.defaultMessage"),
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
                    <Link
                        href={route("crm-campaigns.index")}
                        className={buttonStyles({
                            variant: "ghost",
                            className: "mb-3 px-0",
                        })}
                    >
                        <IconArrowLeft size={18} />{t("campaigns.back")}</Link>
                    <PageHeader
                        title={isEdit ? "Edit CRM Campaign" : "Buat CRM Campaign"}
                        description={t("campaigns.formDescription")}
                    />
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                <IconBroadcast size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("campaigns.infoTitle")}</h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Campaign disimpan sebagai draft dan dapat diproses menjadi audience nyata.</p>
                            </div>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label={t("campaigns.campaignName")} error={errors.name}>
                                <Input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) => setData("name", event.target.value)}
                                />
                            </Field>
                            <Field label={t("campaigns.campaignType")} error={errors.type}>
                                <Select
                                    value={data.type}
                                    onChange={(event) => setData("type", event.target.value)}
                                >
                                    <option value="promo_broadcast">{t("campaigns.types.promoBroadcast")}</option>
                                    <option value="due_date_reminder">{t("campaigns.types.dueDate")}</option>
                                    <option value="repeat_order_reminder">{t("campaigns.types.repeatOrder")}</option>
                                </Select>
                            </Field>
                            <Field label={t("campaigns.channel")} error={errors.channel}>
                                <Select
                                    value={data.channel}
                                    onChange={(event) => setData("channel", event.target.value)}
                                >
                                    <option value="internal">{t("campaigns.channelInternal")}</option>
                                    <option value="whatsapp_link">{t("campaigns.channelWhatsAppLink")}</option>
                                </Select>
                            </Field>
                            <Field label={t("campaigns.saveDraft")}>
                                <Checkbox
                                    checked={data.save_as_draft}
                                    onChange={(event) => setData("save_as_draft", event.target.checked)}
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("campaigns.audienceBuilder")}</h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="md:col-span-2">
                                <Label id="segment-label" className="mb-2 dark:text-slate-300">{t("campaigns.segmentCustomer")}</Label>
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-labelledby="segment-label">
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
                                label={t("campaigns.customerType")}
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
                                label={t("campaigns.receivableStatus")}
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
                                label={t("campaigns.voucherFilter")}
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

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <Field label={t("campaigns.messageTemplate")} error={errors.message_template}>
                            <Textarea
                                rows={5}
                                value={data.message_template}
                                onChange={(event) => setData("message_template", event.target.value)}
                            />
                        </Field>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                        <Link
                            href={route("crm-campaigns.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <FormButton type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : t("campaigns.saveCampaign")}
                        </FormButton>
                    </div>
                </form>
            </div>
        </>
    );
}

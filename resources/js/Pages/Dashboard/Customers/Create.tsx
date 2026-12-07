import { useEffect, useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm, usePage, Link } from "@inertiajs/react";
import type { GeoEntity, TierOption } from "@/Types";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import toast from "react-hot-toast";
import {
    IconDeviceFloppy,
    IconArrowLeft,
} from "@tabler/icons-react";
import { get } from "@/Services/http";
import { useTranslation } from "react-i18next";

export default function Create() {
    const { t } = useTranslation();
    const { errors, provinces = [], tierOptions = [] } = usePage<{
        errors: Record<string, string>;
        provinces: GeoEntity[];
        tierOptions: TierOption[];
    }>().props;

    const { data, setData, post, processing } = useForm({
        name: "",
        no_telp: "",
        address: "",
        is_loyalty_member: false,
        loyalty_tier: "regular",
        province_id: "",
        regency_id: "",
        district_id: "",
        village_id: "",
    });

    const [regencies, setRegencies] = useState<GeoEntity[]>([]);
    const [districts, setDistricts] = useState<GeoEntity[]>([]);
    const [villages, setVillages] = useState<GeoEntity[]>([]);

    const fetchRegencies = async (provinceId) => {
        if (!provinceId) {
            setRegencies([]);
            return;
        }
        const res = await get(route("regions.regencies"), {
            params: { province_id: provinceId },
        });
        setRegencies(res.data);
    };

    const fetchDistricts = async (regencyId) => {
        if (!regencyId) {
            setDistricts([]);
            return;
        }
        const res = await get(route("regions.districts"), {
            params: { regency_id: regencyId },
        });
        setDistricts(res.data);
    };

    const fetchVillages = async (districtId) => {
        if (!districtId) {
            setVillages([]);
            return;
        }
        const res = await get(route("regions.villages"), {
            params: { district_id: districtId },
        });
        setVillages(res.data);
    };

    // reset children when parent changes
    useEffect(() => {
        setData("regency_id", "");
        setData("district_id", "");
        setData("village_id", "");
        setDistricts([]);
        setVillages([]);
        fetchRegencies(data.province_id);
    }, [data.province_id, setData]);

    useEffect(() => {
        setData("district_id", "");
        setData("village_id", "");
        setVillages([]);
        fetchDistricts(data.regency_id);
    }, [data.regency_id, setData]);

    useEffect(() => {
        setData("village_id", "");
        fetchVillages(data.district_id);
    }, [data.district_id, setData]);

    const submit = (e) => {
        e.preventDefault();
        post(route("customers.store"), {
            onSuccess: () => toast.success(t("customers.addedSuccess")),
            onError: () => toast.error(t("customers.addFailed")),
        });
    };

    return (
        <>
            <Head title={t("customers.addCustomer")} />

            <div className="mb-6">
                <Link
                    href={route("customers.index")}
                    className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
                >
                    <IconArrowLeft size={16} />{t("customers.back")}</Link>
                <PageHeader title={t("customers.createTitle")} />
            </div>

            <form onSubmit={submit}>
                <div className="max-w-3xl">
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Field label={t("customers.customerName")} error={errors.name}>
                                <Input
                                    type="text"
                                    placeholder={t("common.placeholders.fullName")}
                                    onChange={(e) =>
                                        setData("name", e.target.value)
                                    }
                                    value={data.name}
                                />
                            </Field>
                            <Field label={t("customers.phoneLabel")} error={errors.no_telp}>
                                <Input
                                    type="text"
                                    placeholder={t("customers.phonePlaceholder")}
                                    onChange={(e) =>
                                        setData("no_telp", e.target.value)
                                    }
                                    value={data.no_telp}
                                />
                            </Field>
                        </div>

                        <div className="rounded-xl border border-primary-100 bg-primary-50/70 p-4 dark:border-primary-900/40 dark:bg-primary-950/20">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{t("customers.activateLoyalty")}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("customers.loyaltyHint")}</p>
                                </div>
                                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                                    <Checkbox
                                        id="is_loyalty_member"
                                        checked={data.is_loyalty_member}
                                        onChange={(e) =>
                                            setData(
                                                "is_loyalty_member",
                                                e.target.checked
                                            )
                                        }
                                    />{t("common.labels.member")}</label>
                            </div>

                            {data.is_loyalty_member && (
                                <Field
                                    label={t("customers.initialTier")}
                                    error={errors.loyalty_tier}
                                    className="mt-4"
                                >
                                    <Select
                                        value={data.loyalty_tier}
                                        onChange={(e) =>
                                            setData(
                                                "loyalty_tier",
                                                e.target.value
                                            )
                                        }
                                    >
                                        {tierOptions.map((tier) => (
                                            <option
                                                key={tier.value}
                                                value={tier.value}
                                            >
                                                {tier.label}
                                            </option>
                                        ))}
                                    </Select>
                                </Field>
                            )}
                        </div>

                        {provinces.length === 0 && (
                            <p className="text-xs text-warning-600 dark:text-warning-400">
                                Data wilayah belum tersedia di server. Kolom wilayah bersifat opsional, pelanggan tetap bisa disimpan.
                            </p>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Field label={t("customers.provinceOptional")} error={errors.province_id}>
                                <Select
                                    value={data.province_id}
                                    onChange={(e) => setData("province_id", e.target.value)}
                                >
                                    <option value="">{t("customers.selectProvince")}</option>
                                    {provinces.map((prov) => (
                                        <option key={prov.code} value={prov.code}>
                                            {prov.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t("customers.cityOptional")} error={errors.regency_id}>
                                <Select
                                    value={data.regency_id}
                                    onChange={(e) => setData("regency_id", e.target.value)}
                                    disabled={!data.province_id}
                                >
                                    <option value="">{t("customers.selectCity")}</option>
                                    {regencies.map((item) => (
                                        <option key={item.code} value={item.code}>
                                            {item.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Field label={t("customers.districtOptional")} error={errors.district_id}>
                                <Select
                                    value={data.district_id}
                                    onChange={(e) => setData("district_id", e.target.value)}
                                    disabled={!data.regency_id}
                                >
                                    <option value="">{t("customers.selectDistrict")}</option>
                                    {districts.map((item) => (
                                        <option key={item.code} value={item.code}>
                                            {item.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t("customers.villageOptional")} error={errors.village_id}>
                                <Select
                                    value={data.village_id}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setData("village_id", val);
                                    }}
                                    disabled={!data.district_id}
                                >
                                    <option value="">{t("customers.selectVillage")}</option>
                                    {villages.map((item) => (
                                        <option
                                            key={item.code}
                                            value={item.code}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>

                        <Field label={t("common.labels.addressDetail")} error={errors.address}>
                            <Textarea
                                placeholder={t("customers.addressPlaceholderFull")}
                                onChange={(e) => setData("address", e.target.value)}
                                value={data.address}
                                rows={3}
                            />
                        </Field>
                    </div>

                    <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                        <Link
                            href={route("customers.index")}
                            className={buttonStyles({
                                variant: "secondary",
                                className: "rounded-xl px-5",
                            })}
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <Button type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : t("common.buttons.save")}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;

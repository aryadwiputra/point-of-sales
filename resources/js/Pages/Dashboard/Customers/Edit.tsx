import React, { useEffect, useState } from "react";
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
import { IconDeviceFloppy, IconArrowLeft } from "@tabler/icons-react";
import { get } from "@/Services/http";
import { useTranslation } from "react-i18next";

export default function Edit({ customer }) {
    const { t } = useTranslation();
    const {
        errors,
        provinces = [],
        regencies = [],
        districts = [],
        villages = [],
        tierOptions = [],
    } = usePage<{
        errors: Record<string, string>;
        provinces: GeoEntity[];
        regencies: GeoEntity[];
        districts: GeoEntity[];
        villages: GeoEntity[];
        tierOptions: TierOption[];
    }>().props;

    const { data, setData, post, processing } = useForm({
        id: customer.id,
        name: customer.name,
        no_telp: customer.no_telp,
        address: customer.address,
        is_loyalty_member: Boolean(customer.is_loyalty_member),
        loyalty_tier: customer.loyalty_tier || "regular",
        province_id: customer.province_id || "",
        regency_id: customer.regency_id || "",
        district_id: customer.district_id || "",
        village_id: customer.village_id || "",
        _method: "PUT",
    });

    const [regencyList, setRegencyList] = useState(regencies);
    const [districtList, setDistrictList] = useState(districts);
    const [villageList, setVillageList] = useState(villages);

    const fetchRegencies = async (provinceId) => {
        if (!provinceId) return setRegencyList([]);
        const res = await get(route("regions.regencies"), {
            params: { province_id: provinceId },
        });
        setRegencyList(res.data);
    };

    const fetchDistricts = async (regencyId) => {
        if (!regencyId) return setDistrictList([]);
        const res = await get(route("regions.districts"), {
            params: { regency_id: regencyId },
        });
        setDistrictList(res.data);
    };

    const fetchVillages = async (districtId) => {
        if (!districtId) return setVillageList([]);
        const res = await get(route("regions.villages"), {
            params: { district_id: districtId },
        });
        setVillageList(res.data);
    };

    // Track previous selection to avoid clearing on initial mount
    const prevProvince = React.useRef(null);
    const prevRegency = React.useRef(null);
    const prevDistrict = React.useRef(null);

    useEffect(() => {
        if (data.province_id) {
            if (
                prevProvince.current &&
                prevProvince.current !== data.province_id
            ) {
                setData("regency_id", "");
                setData("district_id", "");
                setData("village_id", "");
                setDistrictList([]);
                setVillageList([]);
            }
            fetchRegencies(data.province_id);
        } else {
            setRegencyList([]);
            setDistrictList([]);
            setVillageList([]);
            setData("regency_id", "");
            setData("district_id", "");
            setData("village_id", "");
        }
        prevProvince.current = data.province_id;
    }, [data.province_id, setData]);

    useEffect(() => {
        if (data.regency_id) {
            if (prevRegency.current && prevRegency.current !== data.regency_id) {
                setData("district_id", "");
                setData("village_id", "");
                setVillageList([]);
            }
            fetchDistricts(data.regency_id);
        } else {
            setDistrictList([]);
            setVillageList([]);
            setData("district_id", "");
            setData("village_id", "");
        }
        prevRegency.current = data.regency_id;
    }, [data.regency_id, setData]);

    useEffect(() => {
        if (data.district_id) {
            if (
                prevDistrict.current &&
                prevDistrict.current !== data.district_id
            ) {
                setData("village_id", "");
            }
            fetchVillages(data.district_id);
        } else {
            setVillageList([]);
            setData("village_id", "");
        }
        prevDistrict.current = data.district_id;
    }, [data.district_id, setData]);

    const submit = (e) => {
        e.preventDefault();
        post(route("customers.update", customer.id), {
            onSuccess: () => toast.success(t("customers.updated")),
            onError: () => toast.error(t("customers.updateFailed")),
        });
    };

    return (
        <>
            <Head title={t("customers.editCustomer")} />

            <div className="mb-6">
                <Link
                    href={route("customers.index")}
                    className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
                >
                    <IconArrowLeft size={16} />{t("customers.back")}</Link>
                <PageHeader title={t("customers.editCustomer")} description={customer.name} />
            </div>

            <form onSubmit={submit}>
                <div className="max-w-3xl">
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Field label={t("customers.customerName")} error={errors.name}>
                                <Input
                                    type="text"
                                    placeholder={t("customers.namePlaceholderShort")}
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
                                    onChange={(e) => setData("no_telp", e.target.value)}
                                    value={data.no_telp}
                                />
                            </Field>
                        </div>

                        <div className="rounded-xl border border-primary-100 bg-primary-50/70 p-4 dark:border-primary-900/40 dark:bg-primary-950/20">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{t("customers.loyaltyStatus")}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Member code: {customer.member_code || "-"} | poin saat ini: {customer.loyalty_points || 0}
                                    </p>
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
                                    label={t("customers.loyaltyTier")}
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Field label={t("customers.province")} error={errors.province_id}>
                                <Select
                                    value={data.province_id}
                                    onChange={(e) =>
                                        setData("province_id", e.target.value)
                                    }
                                >
                                    <option value="">{t("customers.selectProvince")}</option>
                                    {provinces.map((prov) => (
                                        <option key={prov.code} value={prov.code}>
                                            {prov.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t("customers.city")} error={errors.regency_id}>
                                <Select
                                    value={data.regency_id}
                                    onChange={(e) =>
                                        setData("regency_id", e.target.value)
                                    }
                                    disabled={!data.province_id}
                                >
                                    <option value="">{t("customers.selectCity")}</option>
                                    {regencyList.map((item) => (
                                        <option key={item.code} value={item.code}>
                                            {item.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Field label={t("customers.district")} error={errors.district_id}>
                                <Select
                                    value={data.district_id}
                                    onChange={(e) =>
                                        setData("district_id", e.target.value)
                                    }
                                    disabled={!data.regency_id}
                                >
                                    <option value="">{t("customers.selectDistrict")}</option>
                                    {districtList.map((item) => (
                                        <option key={item.code} value={item.code}>
                                            {item.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t("customers.village")} error={errors.village_id}>
                                <Select
                                    value={data.village_id}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setData("village_id", val);
                                    }}
                                    disabled={!data.district_id}
                                >
                                    <option value="">{t("customers.selectVillage")}</option>
                                    {villageList.map((item) => (
                                        <option key={item.code} value={item.code}>
                                            {item.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>
                        <Field label={t("common.labels.addressDetail")} error={errors.address}>
                            <Textarea
                                placeholder={t("customers.addressPlaceholderShort")}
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
                                : t("common.buttons.saveChanges")}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;

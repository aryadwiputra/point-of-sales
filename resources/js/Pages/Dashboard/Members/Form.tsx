import { useEffect, useRef, useState } from "react";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import type { GeoEntity, TierOption } from "@/Types";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import Checkbox from "@/Components/UI/Checkbox";
import PageHeader from "@/Components/UI/PageHeader";
import {
    IconArrowLeft,
    IconCrown,
    IconDeviceFloppy,
    IconInfoCircle,
} from "@tabler/icons-react";
import { get } from "@/Services/http";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Form({ mode = "create", member = null }) {
    const { t } = useTranslation();
    const isEdit = mode === "edit";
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
        name: member?.name ?? "",
        no_telp: member?.no_telp ?? "",
        address: member?.address ?? "",
        is_loyalty_member: Boolean(member?.is_loyalty_member ?? true),
        loyalty_tier: member?.loyalty_tier ?? "regular",
        province_id: member?.province_id ?? "",
        regency_id: member?.regency_id ?? "",
        district_id: member?.district_id ?? "",
        village_id: member?.village_id ?? "",
        _method: isEdit ? "PUT" : "POST",
    });

    const [regencyList, setRegencyList] = useState(regencies);
    const [districtList, setDistrictList] = useState(districts);
    const [villageList, setVillageList] = useState(villages);
    const prevProvince = useRef(member?.province_id ?? null);
    const prevRegency = useRef(member?.regency_id ?? null);
    const prevDistrict = useRef(member?.district_id ?? null);

    const fetchRegencies = async (provinceId) => {
        if (!provinceId) {
            setRegencyList([]);
            return;
        }

        const response = await get(route("regions.regencies"), {
            params: { province_id: provinceId },
        });
        setRegencyList(response.data);
    };

    const fetchDistricts = async (regencyId) => {
        if (!regencyId) {
            setDistrictList([]);
            return;
        }

        const response = await get(route("regions.districts"), {
            params: { regency_id: regencyId },
        });
        setDistrictList(response.data);
    };

    const fetchVillages = async (districtId) => {
        if (!districtId) {
            setVillageList([]);
            return;
        }

        const response = await get(route("regions.villages"), {
            params: { district_id: districtId },
        });
        setVillageList(response.data);
    };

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
        }

        prevDistrict.current = data.district_id;
    }, [data.district_id, setData]);

    const submit = (event) => {
        event.preventDefault();

        post(
            isEdit ? route("members.update", member.id) : route("members.store"),
            {
                onSuccess: () =>
                    toast.success(
                        isEdit
                            ? "Data member berhasil diperbarui"
                            : "Member baru berhasil didaftarkan"
                    ),
                onError: () =>
                    toast.error(
                        isEdit
                            ? "Gagal memperbarui data member"
                            : "Gagal mendaftarkan member"
                    ),
            }
        );
    };

    return (
        <>
            <Head title={isEdit ? "Edit Member" : "Daftar Member Baru"} />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route("members.index")}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                    >
                        <IconArrowLeft size={16} />
                        Kembali ke Member
                    </Link>
                    <PageHeader
                        title={isEdit ? "Edit Member" : "Daftarkan Member Baru"}
                        description={
                            isEdit
                                ? "Kelola status, tier, dan data dasar member tanpa memutus histori transaksi maupun reward."
                                : "Daftarkan pelanggan sebagai member agar langsung mendapatkan poin, benefit harga member, dan voucher personal."
                        }
                    />
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <div className="rounded-2xl border border-primary-100 bg-primary-50/70 p-4 dark:border-primary-900/40 dark:bg-primary-950/20">
                        <div className="flex items-start gap-3">
                            <div className="mt-0.5 rounded-xl bg-white/80 p-2 text-primary-600 dark:bg-slate-900/70 dark:text-primary-300">
                                <IconInfoCircle size={18} />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                    Cara kerja member
                                </p>
                                <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">
                                    Member otomatis memakai pricing khusus member, earn/redeem poin dari loyalty settings, dan bisa menerima voucher personal di CRM.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                <IconCrown size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    Profil Member
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Lengkapi identitas dasar member untuk pencarian dan histori CRM.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <Field label="Nama Member" error={errors.name}>
                                <Input
                                    type="text"
                                    placeholder="Masukkan nama lengkap"
                                    onChange={(event) =>
                                        setData("name", event.target.value)
                                    }
                                    value={data.name}
                                />
                            </Field>
                            <Field
                                label="No. Handphone"
                                error={errors.no_telp}
                            >
                                <Input
                                    type="text"
                                    placeholder="08xxxxxxxxxx"
                                    onChange={(event) =>
                                        setData("no_telp", event.target.value)
                                    }
                                    value={data.no_telp}
                                />
                            </Field>
                        </div>

                        <div className="mt-4 rounded-2xl border border-primary-100 bg-primary-50/70 p-4 dark:border-primary-900/40 dark:bg-primary-950/20">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                        Status Member
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Nonaktifkan member jika benefit member perlu dihentikan tanpa menghapus histori.
                                    </p>
                                </div>
                                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                                    <Checkbox
                                        checked={data.is_loyalty_member}
                                        onChange={(event) =>
                                            setData(
                                                "is_loyalty_member",
                                                event.target.checked
                                            )
                                        }
                                    />
                                    Aktif
                                </label>
                            </div>

                            <div className="mt-4">
                                <Field
                                    label="Tier Member"
                                    error={errors.loyalty_tier}
                                >
                                    <Select
                                        value={data.loyalty_tier}
                                        onChange={(event) =>
                                            setData(
                                                "loyalty_tier",
                                                event.target.value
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
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                            Wilayah & Alamat
                        </h2>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <Field label="Provinsi" error={errors.province_id}>
                                <Select
                                    value={data.province_id}
                                    onChange={(event) =>
                                        setData("province_id", event.target.value)
                                    }
                                >
                                    <option value="">Pilih Provinsi</option>
                                    {provinces.map((province) => (
                                        <option
                                            key={province.code}
                                            value={province.code}
                                        >
                                            {province.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>

                            <Field label="Kota/Kabupaten" error={errors.regency_id}>
                                <Select
                                    value={data.regency_id}
                                    onChange={(event) =>
                                        setData("regency_id", event.target.value)
                                    }
                                    disabled={!data.province_id}
                                >
                                    <option value="">Pilih Kota/Kabupaten</option>
                                    {regencyList.map((regency) => (
                                        <option key={regency.code} value={regency.code}>
                                            {regency.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                            <Field label="Kecamatan" error={errors.district_id}>
                                <Select
                                    value={data.district_id}
                                    onChange={(event) =>
                                        setData("district_id", event.target.value)
                                    }
                                    disabled={!data.regency_id}
                                >
                                    <option value="">Pilih Kecamatan</option>
                                    {districtList.map((district) => (
                                        <option key={district.code} value={district.code}>
                                            {district.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>

                            <Field label="Kelurahan" error={errors.village_id}>
                                <Select
                                    value={data.village_id}
                                    onChange={(event) =>
                                        setData("village_id", event.target.value)
                                    }
                                    disabled={!data.district_id}
                                >
                                    <option value="">Pilih Kelurahan</option>
                                    {villageList.map((village) => (
                                        <option key={village.code} value={village.code}>
                                            {village.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>

                        <div className="mt-4">
                            <Field label="Alamat Detail" error={errors.address}>
                                <Textarea
                                    placeholder="Alamat lengkap member"
                                    onChange={(event) =>
                                        setData("address", event.target.value)
                                    }
                                    value={data.address}
                                    rows={3}
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-6 dark:border-slate-800">
                        <Link
                            href={route("members.index")}
                            className={buttonStyles({
                                variant: "secondary",
                                className: "rounded-xl px-5",
                            })}
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <Button
                            type="submit"
                            loading={processing}
                            className="rounded-xl px-5"
                        >
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : isEdit
                                ? t("common.buttons.saveChanges")
                                : "Daftarkan Member"}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

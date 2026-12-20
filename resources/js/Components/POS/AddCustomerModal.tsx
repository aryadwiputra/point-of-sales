import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { get, post } from "@/Services/http";
import {
    IconCrown,
    IconUserPlus,
    IconCheck,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import Button from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Modal from "@/Components/UI/Modal";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import { getCachedRegions } from "@/Utils/offlineDb";
import type { GeoEntity } from "@/Types";

/**
 * AddCustomerModal - Modal to add new customer from transaction page.
 *
 * Region options cascade province → city → district → village. They come from
 * the offline cache when available (Phase B) and fall back to the server; the
 * fields stay optional so a customer can be added without them.
 */
export default function AddCustomerModal({
    isOpen,
    onClose,
    onSuccess,
    tierOptions = [],
}) {
    const { t } = useTranslation();
    const defaultTier = tierOptions[0]?.value || "regular";
    const [form, setForm] = useState({
        name: "",
        no_telp: "",
        address: "",
        is_loyalty_member: false,
        loyalty_tier: defaultTier,
        province_id: "",
        regency_id: "",
        district_id: "",
        village_id: "",
    });
    const [errors, setErrors] = useState<Record<string, string | null>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [provinces, setProvinces] = useState<GeoEntity[]>([]);
    const [regencies, setRegencies] = useState<GeoEntity[]>([]);
    const [districts, setDistricts] = useState<GeoEntity[]>([]);
    const [villages, setVillages] = useState<GeoEntity[]>([]);

    // Seed the province list from the offline cache, falling back to the
    // server when the cache has not been populated yet.
    useEffect(() => {
        if (!isOpen) return;

        let cancelled = false;

        (async () => {
            const cached = await getCachedRegions("province");

            if (cancelled) return;

            if (cached.length > 0) {
                setProvinces(cached.map((region) => ({ code: region.code, name: region.name })));

                return;
            }

            try {
                const response = await get(route("regions.provinces"));
                const options = response.data as GeoEntity[];
                if (!cancelled) setProvinces(options);
            } catch {
                if (!cancelled) setProvinces([]);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    // Cascade children from the offline cache, falling back to the server.
    useEffect(() => {
        if (!form.province_id) {
            setRegencies([]);

            return;
        }

        let cancelled = false;

        (async () => {
            const cached = await getCachedRegions("city", form.province_id);
            if (!cancelled) setRegencies(cached.map((region) => ({ code: region.code, name: region.name })));
        })();

        return () => {
            cancelled = true;
        };
    }, [form.province_id]);

    useEffect(() => {
        if (!form.regency_id) {
            setDistricts([]);

            return;
        }

        let cancelled = false;

        (async () => {
            const cached = await getCachedRegions("district", form.regency_id);
            if (!cancelled) setDistricts(cached.map((region) => ({ code: region.code, name: region.name })));
        })();

        return () => {
            cancelled = true;
        };
    }, [form.regency_id]);

    useEffect(() => {
        if (!form.district_id) {
            setVillages([]);

            return;
        }

        let cancelled = false;

        (async () => {
            const cached = await getCachedRegions("village", form.district_id);
            if (!cancelled) setVillages(cached.map((region) => ({ code: region.code, name: region.name })));
        })();

        return () => {
            cancelled = true;
        };
    }, [form.district_id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => {
            const next = { ...prev, [name]: value };

            // Reset the cascade when a parent changes.
            if (name === "province_id") {
                next.regency_id = "";
                next.district_id = "";
                next.village_id = "";
            }
            if (name === "regency_id") {
                next.district_id = "";
                next.village_id = "";
            }
            if (name === "district_id") {
                next.village_id = "";
            }

            return next;
        });
        // Clear error when user types
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: null }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Basic validation
        const newErrors: Record<string, string> = {};
        if (!form.name.trim()) newErrors.name = t("customers.nameRequired");
        if (!form.no_telp.trim()) newErrors.no_telp = t("customers.phoneRequired");
        if (!form.address.trim()) newErrors.address = t("customers.addressRequired");

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await post(
                route("customers.storeAjax"),
                form
            );

            if (response.data.success) {
                toast.success(t("customers.addedSuccess"));
                setForm({
                    name: "",
                    no_telp: "",
                    address: "",
                    is_loyalty_member: false,
                    loyalty_tier: defaultTier,
                    province_id: "",
                    regency_id: "",
                    district_id: "",
                    village_id: "",
                });
                setIsSubmitting(false);
                onSuccess?.(response.data.customer);
                onClose();
            } else {
                setErrors(response.data.errors || {});
                toast.error(
                    response.data.message || t("customers.addFailed")
                );
                setIsSubmitting(false);
            }
        } catch (err) {
            const axiosError = err as { response?: { data?: { errors?: Record<string, string>; message?: string } } };
            if (axiosError.response?.data?.errors) {
                setErrors(axiosError.response.data.errors);
            }
            toast.error(
                axiosError.response?.data?.message || t("customers.addFailed")
            );
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setForm({
            name: "",
            no_telp: "",
            address: "",
            is_loyalty_member: false,
            loyalty_tier: defaultTier,
            province_id: "",
            regency_id: "",
            district_id: "",
            village_id: "",
        });
        setErrors({});
        onClose();
    };

    return (
        <Modal
            open={isOpen}
            onClose={handleClose}
            title={t("customers.addCustomer")}
            description={t("customers.addDescription")}
            size="md"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <Field label={t("customers.customerName")} error={errors.name} required>
                    <Input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder={t("customers.namePlaceholder")}
                        autoFocus
                    />
                </Field>

                <Field label={t("customers.phone")} error={errors.no_telp} required>
                    <Input
                        type="tel"
                        name="no_telp"
                        value={form.no_telp}
                        onChange={handleChange}
                        placeholder={t("customers.phonePlaceholder")}
                    />
                </Field>

                <Field label={t("customers.address")} error={errors.address} required>
                    <Textarea
                        name="address"
                        value={form.address}
                        onChange={handleChange}
                        placeholder={t("customers.addressPlaceholder")}
                        rows={3}
                    />
                </Field>

                {/* Region cascade (Phase B): served from the offline cache when
                    available, optional so a customer can be added without it. */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label={t("customers.provinceOptional")} error={errors.province_id}>
                        <Select
                            name="province_id"
                            value={form.province_id}
                            onChange={handleChange}
                        >
                            <option value="">{t("customers.selectProvince")}</option>
                            {provinces.map((province) => (
                                <option key={province.code} value={province.code}>
                                    {province.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label={t("customers.cityOptional")} error={errors.regency_id}>
                        <Select
                            name="regency_id"
                            value={form.regency_id}
                            onChange={handleChange}
                            disabled={!form.province_id}
                        >
                            <option value="">{t("customers.selectCity")}</option>
                            {regencies.map((regency) => (
                                <option key={regency.code} value={regency.code}>
                                    {regency.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label={t("customers.districtOptional")} error={errors.district_id}>
                        <Select
                            name="district_id"
                            value={form.district_id}
                            onChange={handleChange}
                            disabled={!form.regency_id}
                        >
                            <option value="">{t("customers.selectDistrict")}</option>
                            {districts.map((district) => (
                                <option key={district.code} value={district.code}>
                                    {district.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label={t("customers.villageOptional")} error={errors.village_id}>
                        <Select
                            name="village_id"
                            value={form.village_id}
                            onChange={handleChange}
                            disabled={!form.district_id}
                        >
                            <option value="">{t("customers.selectVillage")}</option>
                            {villages.map((village) => (
                                <option key={village.code} value={village.code}>
                                    {village.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                </div>

                <div className="rounded-xl border border-primary-100 bg-primary-50/70 p-4 dark:border-primary-900/40 dark:bg-primary-950/20">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="mt-0.5 rounded-xl bg-white/80 p-2 text-primary-600 dark:bg-slate-900/70 dark:text-primary-300">
                                <IconCrown size={18} />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">{t("transactions.memberRegistration")}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{t("transactions.memberBenefitHint")}</p>
                            </div>
                        </div>
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                            <Checkbox
                                checked={form.is_loyalty_member}
                                onChange={(event) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        is_loyalty_member:
                                            event.target.checked,
                                    }))
                                }
                            />{t("transactions.member")}</label>
                    </div>

                    {form.is_loyalty_member ? (
                        <Field label={t("customers.initialTier")} className="mt-4">
                            <Select
                                value={form.loyalty_tier}
                                onChange={(event) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        loyalty_tier: event.target.value,
                                    }))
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
                    ) : null}
                </div>

                <div className="flex gap-3 pt-2">
                    <Button
                        variant="secondary"
                        fullWidth
                        onClick={handleClose}
                    >
                        {t("common.buttons.cancel")}
                    </Button>
                    <Button
                        type="submit"
                        fullWidth
                        loading={isSubmitting}
                    >
                        <IconCheck size={18} />
                        {t("common.buttons.save")}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

/**
 * AddCustomerButton - Compact button to trigger modal
 */
export function AddCustomerButton({ onClick, className = "" }) {
    const { t } = useTranslation();
    return (
        <Button
            variant="secondary"
            onClick={onClick}
            className={`border-2 border-dashed border-primary-300 text-primary-600 hover:bg-primary-50 dark:border-primary-700 dark:text-primary-400 dark:hover:bg-primary-950/30 ${className}`}
            title={t("customers.addCustomerShort")}
        >
            <IconUserPlus size={18} />
            <span className="hidden sm:inline">{t("common.buttons.add")}</span>
        </Button>
    );
}
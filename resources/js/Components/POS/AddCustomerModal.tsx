import { useState } from "react";
import { useTranslation } from "react-i18next";
import { post } from "@/Services/http";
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

/**
 * AddCustomerModal - Modal to add new customer from transaction page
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
    });
    const [errors, setErrors] = useState<Record<string, string | null>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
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

                <div className="rounded-xl border border-primary-100 bg-primary-50/70 p-4 dark:border-primary-900/40 dark:bg-primary-950/20">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="mt-0.5 rounded-xl bg-white/80 p-2 text-primary-600 dark:bg-slate-900/70 dark:text-primary-300">
                                <IconCrown size={18} />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                    Registrasi Member
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Aktifkan jika pelanggan perlu langsung menerima benefit harga dan poin member.
                                </p>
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
                            />
                            Member
                        </label>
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
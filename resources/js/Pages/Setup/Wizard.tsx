import { useEffect, useState } from "react";
import { Head, useForm } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import { BrandLogo } from "@/Components/Brand/Logo";
import Button from "@/Components/UI/Button";
import StepShell from "./Steps/StepShell";
import StoreStep from "./Steps/StoreStep";
import BusinessTypeStep from "./Steps/BusinessTypeStep";
import CategoriesStep from "./Steps/CategoriesStep";
import BranchesStep from "./Steps/BranchesStep";
import AccountStep from "./Steps/AccountStep";
import {
    IconBuildingStore,
    IconTags,
    IconUserShield,
    IconBuilding,
} from "@tabler/icons-react";

const DRAFT_KEY = "setup:wizard-draft";

function readDraft<T>(fallback: T): T {
    try {
        const raw = window.localStorage.getItem(DRAFT_KEY);

        return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
    } catch {
        return fallback;
    }
}

const STEPS = [
    "store",
    "businessType",
    "categories",
    "branches",
    "account",
];

export default function Wizard({ businessTypes }) {
    const { t, i18n } = useTranslation();
    const draft = readDraft(null);
    const [step, setStep] = useState(draft?.step ?? 0);

    // Bahasa awal diset oleh applyLocale() di app.tsx dari props.locale.
    // Toggle mengubah client-side + cookie + POST ke server agar pilihan
    // bahasa ikut tersimpan (session + user.locale) dan tidak revert saat
    // masuk dashboard setelah setup selesai.
    const changeLanguage = (locale) => {
        i18n.changeLanguage(locale);
        document.documentElement.lang = locale;
        document.cookie = `locale=${locale}; path=/; max-age=${60 * 60 * 24 * 365}`;
        window.localStorage.setItem("i18nextLng", locale);

        fetch(route("setup.language"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "XMLHttpRequest",
                "X-CSRF-TOKEN":
                    document
                        .querySelector('meta[name="csrf-token"]')
                        ?.getAttribute("content") || "",
            },
            body: JSON.stringify({ locale }),
        });
    };

    const {
        data,
        setData,
        post,
        transform,
        processing,
        errors,
        setError,
        clearErrors,
    } = useForm(readDraft({
            store_name: "",
            store_address: "",
            store_phone: "",
            store_email: "",
            business_type: "",
            categories: [],
            branch_mode: "single",
            branches: [
                {
                    outlet_code: "",
                    outlet_name: "",
                    warehouse_code: "",
                    warehouse_name: "",
                    address: "",
                    phone: "",
                    sales_enabled: true,
                },
            ],
            user_name: "",
            user_email: "",
            password: "",
    }));
    const [customCategory, setCustomCategory] = useState("");

    // Simpan draft agar isi wizard tidak hilang saat refresh. `data` sudah
    // memuat key `step` dari draft sebelumnya, jadi dikecualikan agar nilai
    // `step` state yang sebenarnya yang tersimpan.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            const draftData = data as Record<string, unknown>;
            const { step: _ignored, ...rest } = draftData ?? {};
            window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ step, ...rest }));
        }, 300);

        return () => window.clearTimeout(timer);
    }, [data, step]);

    const addBranch = () => {
        setData("branches", [
            ...data.branches,
            {
                outlet_code: "",
                outlet_name: "",
                warehouse_code: "",
                warehouse_name: "",
                address: "",
                phone: "",
                sales_enabled: true,
            },
        ]);
    };

    const removeBranch = (index) => {
        if (data.branches.length <= 1) return;
        setData(
            "branches",
            data.branches.filter((_, i) => i !== index),
        );
        clearErrors(`branches.${index}`);
    };

    const updateBranch = (index: number, field: string, value: unknown) => {
        const next = data.branches.map((branch, i) =>
            i === index ? { ...branch, [field]: value } : branch,
        );
        setData("branches", next);
        clearErrors(`branches.${index}.${field}` as Parameters<typeof clearErrors>[0]);
    };

    const toggleCategory = (name) => {
        setData(
            "categories",
            data.categories.includes(name)
                ? data.categories.filter((c) => c !== name)
                : [...data.categories, name],
        );
        clearErrors("categories");
    };

    const addCustomCategory = () => {
        const name = customCategory.trim();
        if (!name || data.categories.includes(name)) return;
        setData("categories", [...data.categories, name]);
        setCustomCategory("");
    };

    const validateStep = () => {
        const nextErrors: Record<string, string> = {};
        if (step === 0 && !data.store_name.trim()) {
            nextErrors.store_name = t("setup.required");
        }
        if (step === 1 && !data.business_type) {
            nextErrors.business_type = t("setup.required");
        }
        if (step === 2 && data.categories.length === 0) {
            nextErrors.categories = t("setup.required");
        }
        if (step === 3 && data.branch_mode === "multi") {
            const branchErrors: Record<string, string> = {};
            const outletCodes = new Set();
            const warehouseCodes = new Set();
            data.branches.forEach((branch, i) => {
                if (!branch.outlet_code.trim()) {
                    branchErrors[`branches.${i}.outlet_code`] = t(
                        "setup.required",
                    );
                } else if (outletCodes.has(branch.outlet_code.trim())) {
                    branchErrors[`branches.${i}.outlet_code`] = t(
                        "setup.duplicateCode",
                    );
                } else {
                    outletCodes.add(branch.outlet_code.trim());
                }
                if (!branch.outlet_name.trim()) {
                    branchErrors[`branches.${i}.outlet_name`] = t(
                        "setup.required",
                    );
                }
                if (!branch.warehouse_code.trim()) {
                    branchErrors[`branches.${i}.warehouse_code`] = t(
                        "setup.required",
                    );
                } else if (warehouseCodes.has(branch.warehouse_code.trim())) {
                    branchErrors[`branches.${i}.warehouse_code`] = t(
                        "setup.duplicateCode",
                    );
                } else {
                    warehouseCodes.add(branch.warehouse_code.trim());
                }
                if (!branch.warehouse_name.trim()) {
                    branchErrors[`branches.${i}.warehouse_name`] = t(
                        "setup.required",
                    );
                }
            });
            Object.assign(nextErrors, branchErrors);
        }
        if (Object.keys(nextErrors).length) {
            setError(nextErrors);
            return false;
        }
        return true;
    };

    const next = (event) => {
        event?.preventDefault();
        event?.stopPropagation();
        if (validateStep()) setStep((currentStep) => currentStep + 1);
    };

    const submit = () => {
        if (!validateStep()) return;

        transform((formData) => ({
                ...formData,
                categories: formData.categories.map((category) => {
                    const prefix = `__setup:${formData.business_type}:`;

                    return category.startsWith(prefix)
                        ? t(
                              `setup.categoryOptions.${formData.business_type}.${category.slice(prefix.length)}`,
                          )
                        : category;
                }),
            }));
        post(route("setup.store"), {
            forceFormData: true,
            onSuccess: () => window.localStorage.removeItem(DRAFT_KEY),
        });
    };

    const selectedType = businessTypes?.find(
        (b) => b.key === data.business_type,
    );

    const stepIcons = [
        IconBuildingStore,
        IconBuildingStore,
        IconTags,
        IconBuilding,
        IconUserShield,
    ];

    return (
        <>
            <Head title={t("setup.title")} />

            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
                <div className="w-full max-w-2xl">
                    <div className="flex items-center mb-8 justify-center">
                        <BrandLogo height={56} />
                    </div>

                    <div className="flex justify-center gap-1 mb-4">
                        {["id", "en"].map((locale) => (
                            <Button
                                key={locale}
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => changeLanguage(locale)}
                                className={`rounded-full ${
                                    i18n.language.startsWith(locale)
                                        ? "bg-primary-100 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300"
                                        : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                                }`}
                            >
                                {locale === "id" ? "Indonesia" : "English"}
                            </Button>
                        ))}
                    </div>

                    <StepShell
                        step={step}
                        steps={STEPS}
                        icons={stepIcons}
                        t={t}
                        onBack={() =>
                            setStep((currentStep) => currentStep - 1)
                        }
                        onNext={next}
                        onSubmit={submit}
                        processing={processing}
                    >
                        {step === 0 && (
                            <StoreStep
                                data={data}
                                errors={errors}
                                setData={setData}
                                t={t}
                            />
                        )}

                        {step === 1 && (
                            <BusinessTypeStep
                                businessTypes={businessTypes}
                                data={data}
                                errors={errors}
                                setData={setData}
                                clearErrors={clearErrors}
                                t={t}
                            />
                        )}

                        {step === 2 && (
                            <CategoriesStep
                                selectedType={selectedType}
                                data={data}
                                errors={errors}
                                customCategory={customCategory}
                                setCustomCategory={setCustomCategory}
                                addCustomCategory={addCustomCategory}
                                toggleCategory={toggleCategory}
                                t={t}
                            />
                        )}

                        {step === 3 && (
                            <BranchesStep
                                data={data}
                                errors={errors}
                                addBranch={addBranch}
                                removeBranch={removeBranch}
                                updateBranch={updateBranch}
                                setData={setData}
                                t={t}
                            />
                        )}

                        {step === 4 && (
                            <AccountStep
                                data={data}
                                errors={errors}
                                setData={setData}
                                t={t}
                            />
                        )}
                    </StepShell>
                </div>
            </div>
        </>
    );
}
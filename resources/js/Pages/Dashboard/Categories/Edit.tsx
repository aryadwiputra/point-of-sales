import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm, usePage, Link } from "@inertiajs/react";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
    IconDeviceFloppy,
    IconArrowLeft,
    IconPhoto,
} from "@tabler/icons-react";

export default function Edit({ category }) {
    const { errors } = usePage().props;
    const { t } = useTranslation();

    const { data, setData, post, processing } = useForm({
        id: category.id,
        name: category.name,
        description: category.description,
        image: "",
        _method: "PUT",
    });

    const [imagePreview, setImagePreview] = useState(category.image || null);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setData("image", file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const submit = (e) => {
        e.preventDefault();
        post(route("categories.update", category.id), {
            onSuccess: () => toast.success(t("categories.updated")),
            onError: () => toast.error(t("categories.updateFailed")),
        });
    };

    return (
        <>
            <Head title={t("categories.editCategory")} />

            <div className="mb-6">
                <Link
                    href={route("categories.index")}
                    className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
                >
                    <IconArrowLeft size={16} />{t("categories.back")}</Link>
                <PageHeader title={t("categories.editCategory")} description={category.name} />
            </div>

            <form onSubmit={submit}>
                <div className="max-w-2xl">
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                                    <IconPhoto size={16} />{t("common.labels.image")}</h3>
                                <div className="aspect-video rounded-xl bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden mb-3">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt={t("common.labels.preview")}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <IconPhoto
                                            size={32}
                                            className="text-slate-400"
                                        />
                                    )}
                                </div>
                                <Field label={t("common.buttons.uploadImage")} error={errors.image}>
                                    <Input
                                        type="file"
                                        onChange={handleImageChange}
                                        accept="image/*"
                                    />
                                </Field>
                            </div>

                            <div className="space-y-4">
                                <Field label={t("categories.categoryName")} error={errors.name}>
                                    <Input
                                        type="text"
                                        placeholder={t("categories.namePlaceholder")}
                                        onChange={(e) =>
                                            setData("name", e.target.value)
                                        }
                                        value={data.name}
                                    />
                                </Field>
                                <Field
                                    label={t("categories.descriptionOptional")}
                                    error={errors.description}
                                >
                                    <Textarea
                                        placeholder={t("categories.descriptionPlaceholder")}
                                        onChange={(e) =>
                                            setData(
                                                "description",
                                                e.target.value
                                            )
                                        }
                                        value={data.description}
                                        rows={4}
                                    />
                                </Field>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                            <Link
                                href={route("categories.index")}
                                className={buttonStyles({ variant: "secondary" })}
                            >
                                {t("common.buttons.cancel")}
                            </Link>
                            <Button
                                type="submit"
                                disabled={processing}
                                loading={processing}
                            >
                                <IconDeviceFloppy size={18} />
                                {processing
                                    ? t("common.buttons.saving")
                                    : t("common.buttons.saveChanges")}
                            </Button>
                        </div>
                    </div>
                </div>
            </form>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;
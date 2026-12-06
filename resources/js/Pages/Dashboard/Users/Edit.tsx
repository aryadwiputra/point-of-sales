import { useState } from "react";
import { Head, usePage, useForm, Link } from "@inertiajs/react";
import type { RoleEntity, UserEntity, OutletEntity } from "@/Types";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconDeviceFloppy,
    IconArrowLeft,
    IconShield,
} from "@tabler/icons-react";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Fieldset from "@/Components/UI/Fieldset";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import PageHeader from "@/Components/UI/PageHeader";
import Select from "@/Components/UI/Select";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Edit() {
    const { roles, user, outlets = [] } = usePage<{
        roles: RoleEntity[];
        user: UserEntity;
        outlets: OutletEntity[];
    }>().props;
    const { t } = useTranslation();

    const { data, setData, post, errors, processing } = useForm({
        name: user.name,
        email: user.email,
        password: "",
        password_confirmation: "",
        selectedRoles: user.roles.map((role) => role.name),
        avatar: null,
        _method: "PUT",
        outlet_ids: user.outlets?.map((outlet) => outlet.id) ?? [],
        default_outlet_id:
            user.outlets?.find((outlet) => outlet.pivot?.is_default)?.id ??
            null,
    });

    const [avatarPreview, setAvatarPreview] = useState(user.avatar || null);

    const setSelectedRoles = (e) => {
        let items = [...data.selectedRoles];
        if (items.includes(e.target.value)) {
            items = items.filter((name) => name !== e.target.value);
        } else {
            items.push(e.target.value);
        }
        setData("selectedRoles", items);
    };

    const submit = (e) => {
        e.preventDefault();
        post(route("users.update", user.id), {
            onSuccess: () => toast.success("Pengguna berhasil diperbarui"),
            onError: () => toast.error("Gagal memperbarui pengguna"),
        });
    };

    return (
        <>
            <Head title="Edit Pengguna" />

            <PageHeader
                className="mb-6"
                title="Edit Pengguna"
                description={`${user.name} • ${user.email}`}
                actions={
                    <Link
                        href={route("users.index")}
                        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                    >
                        <IconArrowLeft size={16} />
                        Kembali ke Pengguna
                    </Link>
                }
            />

            <form onSubmit={submit}>
                <div className="max-w-2xl space-y-6">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
                            Informasi Akun
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2 flex items-center gap-3">
                                <div className="w-14 h-14 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-600 font-semibold shrink-0">
                                    {avatarPreview ? (
                                        <img
                                            src={avatarPreview}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <span>
                                            {user.name
                                                ? user.name
                                                      .charAt(0)
                                                      .toUpperCase()
                                                : "?"}
                                        </span>
                                    )}
                                </div>
                                <div className="flex-1">
                                    <Field label="Avatar" error={errors.avatar}>
                                        <Input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                                const file = e.target.files[0];
                                                if (file) {
                                                    setData("avatar", file);
                                                    setAvatarPreview(
                                                        URL.createObjectURL(file)
                                                    );
                                                }
                                            }}
                                        />
                                    </Field>
                                </div>
                            </div>
                            <Field label="Nama Lengkap" error={errors.name}>
                                <Input
                                    type="text"
                                    placeholder="Nama pengguna"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData("name", e.target.value)
                                    }
                                />
                            </Field>
                            <Field label="Email" error={errors.email}>
                                <Input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData("email", e.target.value)
                                    }
                                    disabled
                                    className="opacity-60"
                                />
                            </Field>
                            <Field
                                label="Kata Sandi Baru"
                                error={errors.password}
                            >
                                <Input
                                    type="password"
                                    placeholder="Kosongkan jika tidak diubah"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData("password", e.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Konfirmasi Kata Sandi"
                                error={errors.password_confirmation}
                            >
                                <Input
                                    type="password"
                                    placeholder="Ulangi kata sandi baru"
                                    value={data.password_confirmation}
                                    onChange={(e) =>
                                        setData(
                                            "password_confirmation",
                                            e.target.value
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </div>

                    <Fieldset
                        legend="Outlet yang Diizinkan"
                        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="space-y-3">
                            {outlets.map((outlet) => (
                                <Label
                                    key={outlet.id}
                                    htmlFor={`outlet-${outlet.id}`}
                                    className="!flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300"
                                >
                                    <Checkbox
                                        id={`outlet-${outlet.id}`}
                                        checked={data.outlet_ids.includes(
                                            outlet.id
                                        )}
                                        onChange={(event) =>
                                            setData(
                                                "outlet_ids",
                                                event.target.checked
                                                    ? [
                                                          ...data.outlet_ids,
                                                          outlet.id,
                                                      ]
                                                    : data.outlet_ids.filter(
                                                          (id) => id !== outlet.id
                                                      )
                                            )
                                        }
                                    />
                                    {outlet.name} ({outlet.code})
                                </Label>
                            ))}
                        </div>
                        <Field label="Outlet Default" className="mt-4">
                            <Select
                                id="default_outlet_id"
                                value={data.default_outlet_id ?? ""}
                                onChange={(event) =>
                                    setData(
                                        "default_outlet_id",
                                        event.target.value
                                            ? Number(event.target.value)
                                            : null
                                    )
                                }
                            >
                                <option value="">
                                    Outlet default (opsional)
                                </option>
                                {outlets.map((outlet) => (
                                    <option key={outlet.id} value={outlet.id}>
                                        {outlet.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </Fieldset>

                    <Fieldset
                        legend={
                            <span className="flex items-center gap-2">
                                <IconShield size={16} aria-hidden="true" />
                                Akses Group
                            </span>
                        }
                        error={errors.selectedRoles}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6"
                    >
                        <div className="flex flex-wrap gap-4">
                            {roles.map((role, i) => (
                                <Label
                                    key={i}
                                    htmlFor={`role-${i}`}
                                    className={`!flex items-center gap-2.5 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                                        data.selectedRoles.includes(role.name)
                                            ? "border-primary-500 bg-primary-50 dark:bg-primary-950/50"
                                            : "border-slate-200 dark:border-slate-700 hover:border-primary-300"
                                    }`}
                                >
                                    <Checkbox
                                        id={`role-${i}`}
                                        value={role.name}
                                        onChange={setSelectedRoles}
                                        checked={data.selectedRoles.includes(
                                            role.name
                                        )}
                                    />
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 capitalize">
                                        {role.name}
                                    </span>
                                </Label>
                            ))}
                        </div>
                    </Fieldset>

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route("users.index")}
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
                            {processing ? t("common.buttons.saving") : t("common.buttons.saveChanges")}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;
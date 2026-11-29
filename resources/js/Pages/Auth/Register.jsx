import { useEffect, useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import AuthBotGuardFields from "@/Components/AuthBotGuardFields";
import { BrandMark } from "@/Components/Brand/Logo";
import Button, { IconButton } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import {
    IconUser,
    IconMail,
    IconLock,
    IconEye,
    IconEyeOff,
    IconLoader2,
    IconCheck,
} from "@tabler/icons-react";

export default function Register({ botGuard }) {
    const honeypotField = botGuard?.honeypot_field || "company_website";
    const tokenField = botGuard?.token_field || "bot_guard_token";
    const { data, setData, post, processing, errors, reset } = useForm({
        name: "",
        email: "",
        password: "",
        password_confirmation: "",
        [honeypotField]: "",
        [tokenField]: botGuard?.token || "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    useEffect(() => {
        return () => reset("password", "password_confirmation");
    }, []);

    const submit = (e) => {
        e.preventDefault();
        post(route("register"));
    };

    return (
        <>
            <Head title="Daftar" />

            <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
                {/* Left - Decoration */}
                <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary-500 to-primary-700 items-center justify-center p-12">
                    <div className="max-w-md text-center text-white">
                        <BrandMark size={96} tone="white" className="mx-auto mb-8" />
                        <h2 className="text-3xl font-bold mb-4">
                            Bergabung Bersama Kami
                        </h2>
                        <p className="text-lg opacity-90">
                            Mulai kelola bisnis Anda dengan Dikasir
                            yang modern, cepat, dan mudah digunakan.
                        </p>
                        <div className="mt-8 space-y-3">
                            {[
                                "Gratis untuk memulai",
                                "Setup dalam 5 menit",
                                "Dukungan penuh",
                            ].map((feature, i) => (
                                <div
                                    key={i}
                                    className="flex items-center justify-center gap-2 text-sm font-medium"
                                >
                                    <IconCheck
                                        size={18}
                                        className="text-white/80"
                                    />
                                    {feature}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right - Form */}
                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="w-full max-w-md">
                        {/* Logo */}
                        <div className="mb-8">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-2.5 mb-6"
                            >
                                <BrandMark size={34} />
                                <span className="text-xl font-bold text-slate-900 dark:text-white">
                                    Dikasir
                                </span>
                            </Link>
                            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                                Buat Akun Baru
                            </h1>
                            <p className="mt-2 text-slate-600 dark:text-slate-400">
                                Daftarkan bisnis Anda sekarang
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={submit} className="space-y-5">
                            <AuthBotGuardFields
                                botGuard={botGuard}
                                data={data}
                                setData={setData}
                            />
                            {errors.human && (
                                <div className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600 dark:bg-danger-950/40 dark:text-danger-300">
                                    {errors.human}
                                </div>
                            )}
                            {/* Name */}
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconUser size={20} />
                                </div>
                                <Field label="Nama Lengkap" error={errors.name}>
                                    <Input
                                        id="name"
                                        type="text"
                                        value={data.name}
                                        onChange={(e) =>
                                            setData("name", e.target.value)
                                        }
                                        placeholder="Nama Anda"
                                        className="h-12 rounded-xl pl-12 pr-4 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                                    />
                                </Field>
                            </div>

                            {/* Email */}
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconMail size={20} />
                                </div>
                                <Field label="Email" error={errors.email}>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setData("email", e.target.value)
                                        }
                                        placeholder="nama@email.com"
                                        className="h-12 rounded-xl pl-12 pr-4 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                                    />
                                </Field>
                            </div>

                            {/* Password */}
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconLock size={20} />
                                </div>
                                <Field label="Password" error={errors.password}>
                                    <Input
                                        id="password"
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        value={data.password}
                                        onChange={(e) =>
                                            setData("password", e.target.value)
                                        }
                                        placeholder="Minimal 8 karakter"
                                        className="h-12 rounded-xl pl-12 pr-12 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                                    />
                                </Field>
                                <IconButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute right-3 top-[3.125rem] -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    {showPassword ? (
                                        <IconEyeOff size={20} />
                                    ) : (
                                        <IconEye size={20} />
                                    )}
                                </IconButton>
                            </div>

                            {/* Confirm Password */}
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconLock size={20} />
                                </div>
                                <Field
                                    label="Konfirmasi Password"
                                    error={errors.password_confirmation}
                                >
                                    <Input
                                        id="password_confirmation"
                                        type={
                                            showConfirmPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={data.password_confirmation}
                                        onChange={(e) =>
                                            setData(
                                                "password_confirmation",
                                                e.target.value
                                            )
                                        }
                                        placeholder="Ulangi password"
                                        className="h-12 rounded-xl pl-12 pr-12 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                                    />
                                </Field>
                                <IconButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    label={showConfirmPassword ? "Sembunyikan password" : "Tampilkan password"}
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                    className="absolute right-3 top-[3.125rem] -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    {showConfirmPassword ? (
                                        <IconEyeOff size={20} />
                                    ) : (
                                        <IconEye size={20} />
                                    )}
                                </IconButton>
                            </div>

                            {/* Submit */}
                            <Button
                                type="submit"
                                disabled={processing}
                                fullWidth
                                className="h-12 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 font-semibold hover:from-primary-600 hover:to-primary-700 focus:ring-4 focus:ring-primary-500/30"
                            >
                                {processing ? (
                                    <>
                                        <IconLoader2
                                            size={20}
                                            className="animate-spin"
                                        />
                                        Memproses...
                                    </>
                                ) : (
                                    "Daftar Sekarang"
                                )}
                            </Button>

                            {/* Login Link */}
                            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                                Sudah punya akun?{" "}
                                <Link
                                    href="/login"
                                    className="text-primary-500 hover:text-primary-600 font-semibold"
                                >
                                    Masuk disini
                                </Link>
                            </p>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}
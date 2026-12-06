import { useEffect } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import AuthBotGuardFields from "@/Components/AuthBotGuardFields";
import { BrandLogo } from "@/Components/Brand/Logo";
import Button, { IconButton } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import {
    IconMail,
    IconLock,
    IconEye,
    IconEyeOff,
    IconLoader2,
    IconInfoCircle,
} from "@tabler/icons-react";
import { useState } from "react";

export default function Login({ status, canResetPassword, canRegister, botGuard }) {
    const { t } = useTranslation();
    const demoAccounts = t("auth.login.demoAccounts", { returnObjects: true }) as { email: string; label: string }[];
    const honeypotField = botGuard?.honeypot_field || "company_website";
    const tokenField = botGuard?.token_field || "bot_guard_token";
    const { data, setData, post, processing, errors, reset } = useForm({
        email: "",
        password: "",
        remember: false,
        human: "",
        [honeypotField]: "",
        [tokenField]: botGuard?.token || "",
    });
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        return () => reset("password");
    }, [reset]);

    const submit = (e) => {
        e.preventDefault();
        post(route("login"));
    };

    return (
        <>
            <Head title={t("auth.login.title")}>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
                {/* Left - Form */}
                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="w-full max-w-md">
                        {/* Logo */}
                        <div className="mb-8">
                            <Link
                                href="/"
                                className="inline-flex items-center mb-6"
                            >
                                <BrandLogo height={48} />
                            </Link>
                            <PageHeader
                                title={t("auth.login.subtitle")}
                                description={t("auth.login.description")}
                            />
                        </div>

                        {/* Status Message */}
                        {status && (
                            <div className="mb-6 p-4 rounded-xl bg-success-50 dark:bg-success-950/50 text-success-700 dark:text-success-400 text-sm">
                                {status}
                            </div>
                        )}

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
                            {/* Email */}
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconMail size={20} />
                                </div>
                                <Field
                                    label={t("auth.login.email")}
                                    error={errors.email}
                                >
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setData("email", e.target.value)
                                        }
                                        placeholder={t("auth.login.emailPlaceholder")}
                                        className="h-12 rounded-xl pl-12 pr-4 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                                    />
                                </Field>
                            </div>

                            {/* Password */}
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconLock size={20} />
                                </div>
                                <Field
                                    label={t("auth.login.password")}
                                    error={errors.password}
                                >
                                    <Input
                                        id="password"
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        name="password"
                                        value={data.password}
                                        onChange={(e) =>
                                            setData("password", e.target.value)
                                        }
                                        placeholder={t("auth.login.passwordPlaceholder")}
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

                            {/* Remember & Forgot */}
                            <div className="flex items-center justify-between">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <Checkbox
                                        checked={data.remember}
                                        onChange={(e) =>
                                            setData(
                                                "remember",
                                                e.target.checked
                                            )
                                        }
                                        className="dark:border-slate-600"
                                    />
                                    <span className="text-sm text-slate-600 dark:text-slate-400">
                                        {t("auth.login.remember")}
                                    </span>
                                </label>

                                {canResetPassword && (
                                    <Link
                                        href={route("password.request")}
                                        className="text-sm text-primary-500 hover:text-primary-600 font-medium"
                                    >
                                        {t("auth.login.forgotPassword")}
                                    </Link>
                                )}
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
                                        {t("common.labels.processing")}
                                    </>
                                ) : (
                                    t("auth.login.submit")
                                )}
                            </Button>

                            {/* Register Link */}
                            {canRegister && (
                                <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                                    {t("auth.login.noAccount")}{" "}
                                    <Link
                                        href="/register"
                                        className="text-primary-500 hover:text-primary-600 font-semibold"
                                    >
                                        {t("auth.login.registerLink")}
                                    </Link>
                                </p>
                            )}

                            {/* Demo Accounts */}
                            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-4">
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    {t("auth.login.demoTitle")}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                    {t("auth.login.demoDescription")}
                                </p>
                                <div className="mt-3 grid gap-1.5">
                                    {Array.isArray(demoAccounts) &&
                                        demoAccounts.map((account) => (
                                            <button
                                                key={account.email}
                                                type="button"
                                                onClick={() => {
                                                    setData("email", account.email);
                                                    setData("password", "password");
                                                }}
                                                className="flex items-center justify-between gap-3 rounded-lg bg-white dark:bg-slate-800 px-3 py-2 text-left text-sm ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-primary-400 dark:hover:ring-primary-500 transition"
                                            >
                                                <span className="font-medium text-slate-700 dark:text-slate-200">
                                                    {account.email}
                                                </span>
                                                <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                                                    {account.label}
                                                </span>
                                            </button>
                                        ))}
                                </div>
                                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                    <IconInfoCircle size={14} className="shrink-0" />
                                    {t("auth.login.demoResetNote")}
                                </p>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Right - Image/Decoration */}
                <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary-500 to-primary-700 items-center justify-center p-12">
                    <div className="max-w-md text-center text-white">
                        <BrandLogo height={80} tone="white" className="mx-auto mb-8" />
                        <h2 className="text-3xl font-bold mb-4">
                            {t("auth.login.heroTitle")}
                        </h2>
                        <p className="text-lg opacity-90">
                            {t("auth.login.heroDescription")}
                        </p>
                        <div className="mt-8 flex flex-wrap justify-center gap-3">
                            {(t("auth.login.features", { returnObjects: true }) as string[]).map((feature, i) => (
                                <span
                                    key={i}
                                    className="px-4 py-2 bg-white/20 rounded-full text-sm font-medium"
                                >
                                    {feature}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
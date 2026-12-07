import { useTranslation } from "react-i18next";
import { Head, Link, useForm } from "@inertiajs/react";
import { BrandLogo } from "@/Components/Brand/Logo";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import {
    IconMail,
    IconLoader2,
    IconArrowLeft,
} from "@tabler/icons-react";
import AuthBotGuardFields from "@/Components/AuthBotGuardFields";

export default function ForgotPassword({ status, botGuard }) {
    const { t } = useTranslation();
    const honeypotField = botGuard?.honeypot_field || "company_website";
    const tokenField = botGuard?.token_field || "bot_guard_token";
    const { data, setData, post, processing, errors } = useForm({
        email: "",
        human: "",
        [honeypotField]: "",
        [tokenField]: botGuard?.token || "",
    });

    const submit = (e) => {
        e.preventDefault();

        post(route("password.email"));
    };

    return (
        <>
            <Head title={t("auth.forgotPassword.title")} />

            <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="w-full max-w-md">
                        <div className="mb-8">
                            <Link
                                href="/"
                                className="inline-flex items-center mb-6"
                            >
                                <BrandLogo height={48} />
                            </Link>
                            <PageHeader
                                title={t("auth.forgotPassword.subtitle")}
                                description={t("auth.forgotPassword.description")}
                            />
                        </div>

                        {status && (
                            <div className="mb-6 rounded-xl bg-success-50 p-4 text-sm text-success-700 dark:bg-success-950/50 dark:text-success-400">
                                {status}
                            </div>
                        )}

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
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconMail size={20} />
                                </div>
                                <Field label={t("common.labels.email")} error={errors.email}>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData("email", e.target.value)}
                                        className="h-12 rounded-lg pl-12 pr-4 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                                        placeholder={t("auth.login.emailPlaceholder")}
                                    />
                                </Field>
                            </div>

                            <div className="flex gap-3">
                                <Link
                                    href={route("login")}
                                    className={`${buttonStyles({ variant: "secondary" })} h-12 flex-1`}
                                >
                                    <IconArrowLeft size={18} />
                                    {t("common.buttons.back")}
                                </Link>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="h-12 flex-1 bg-gradient-to-r from-primary-500 to-primary-600 font-semibold hover:from-primary-600 hover:to-primary-700"
                                >
                                    {processing ? (
                                        <>
                                            <IconLoader2 size={18} className="animate-spin" />{t("auth.forgotPassword.submitting")}</>
                                    ) : (
                                        "Kirim Link Reset"
                                    )}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary-500 to-primary-700 items-center justify-center p-12">
                    <div className="max-w-md text-center text-white">
                        <div className="w-24 h-24 rounded-lg bg-white/20 flex items-center justify-center mx-auto mb-8">
                            <IconMail size={48} />
                        </div>
                        <h2 className="text-3xl font-bold mb-4">{t("auth.forgotPassword.secureRecovery")}</h2>
                        <p className="text-lg opacity-90">
                            Link reset password membantu memulihkan akses akun tanpa membuka jalur bypass ke dashboard.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
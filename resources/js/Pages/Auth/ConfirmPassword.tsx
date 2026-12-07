import { useEffect, useMemo, useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { BrandLogo } from "@/Components/Brand/Logo";
import Button, { IconButton } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import {
    IconShieldLock,
    IconLock,
    IconEye,
    IconEyeOff,
    IconLoader2,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function ConfirmPassword({ challenge = null }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors, reset } = useForm({
        password: "",
    });
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        return () => {
            reset("password");
        };
    }, [reset]);

    const challengeLabel = useMemo(() => {
        if (!challenge?.route) {
            return t("auth.confirmPassword.action");
        }

        return challenge.route.replaceAll(".", " / ");
    }, [challenge, t]);

    const submit = (e) => {
        e.preventDefault();

        post(route("password.confirm"));
    };

    return (
        <>
            <Head title={t("auth.confirmPassword.title")} />

            <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="w-full max-w-md">
                        <div className="mb-8">
                            <Link href="/" className="inline-flex items-center mb-6">
                                <BrandLogo height={48} />
                            </Link>
                            <div className="w-14 h-14 rounded-lg bg-primary-100 dark:bg-primary-950/50 flex items-center justify-center mb-5">
                                <IconShieldLock size={28} className="text-primary-600 dark:text-primary-400" />
                            </div>
                            <PageHeader
                                title={t("auth.confirmPassword.title")}
                                description={t("auth.confirmPassword.hint", { action: challengeLabel })}
                            />
                        </div>

                        <form onSubmit={submit} className="space-y-5">
                            <div className="relative">
                                <div className="absolute left-4 top-[3.125rem] -translate-y-1/2 text-slate-400">
                                    <IconLock size={20} />
                                </div>
                                <Field label={t("common.labels.password")} error={errors.password}>
                                    <Input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        value={data.password}
                                        onChange={(e) => setData("password", e.target.value)}
                                        className="h-12 rounded-lg pl-12 pr-12 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                                        autoFocus
                                        placeholder={t("auth.confirmPassword.placeholder")}
                                    />
                                </Field>
                                <IconButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    label={showPassword ? t("auth.confirmPassword.hidePassword") : t("auth.confirmPassword.showPassword")}
                                    onClick={() => setShowPassword((value) => !value)}
                                    className="absolute right-3 top-[3.125rem] -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
                                </IconButton>
                            </div>

                            <Button
                                type="submit"
                                disabled={processing}
                                fullWidth
                                className="h-12 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 font-semibold hover:from-primary-600 hover:to-primary-700 focus:ring-4 focus:ring-primary-500/30"
                            >
                                {processing ? (
                                    <>
                                        <IconLoader2 size={18} className="animate-spin" />
                                        {t("auth.confirmPassword.verifying")}
                                    </>
                                ) : (
                                    t("auth.confirmPassword.submit")
                                )}
                            </Button>
                        </form>
                    </div>
                </div>

                <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary-500 to-primary-700 items-center justify-center p-12">
                    <div className="max-w-md text-center text-white">
                        <div className="w-24 h-24 rounded-lg bg-white/20 flex items-center justify-center mx-auto mb-8">
                            <IconShieldLock size={48} />
                        </div>
                        <h2 className="text-3xl font-bold mb-4">{t("auth.confirmPassword.description")}</h2>
                        <p className="text-lg opacity-90">
                            {t("auth.confirmPassword.descriptionBody")}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
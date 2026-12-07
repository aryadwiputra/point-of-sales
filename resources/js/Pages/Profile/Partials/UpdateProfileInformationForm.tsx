import { useForm, usePage } from '@inertiajs/react';
import { Transition } from '@headlessui/react';
import { useEffect, useState } from 'react';
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import { useTranslation } from "react-i18next";

export default function UpdateProfileInformation({ className = '' }) {
    const { t } = useTranslation();
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful, reset } = useForm({
        name: user.name,
        email: user.email,
        avatar: null,
    });

    const [preview, setPreview] = useState(user.avatar || null);

    const submit = (e) => {
        e.preventDefault();

        patch(route('profile.update'), {
            onSuccess: () => {
                reset('avatar');
            },
            preserveScroll: true,
        });
    };

    useEffect(() => {
        return () => {
            if (preview && preview.startsWith('blob:')) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-slate-900 dark:text-white">{t("profile.info.title")}</h2>

                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {t("profile.info.description")}
                </p>
            </header>

            <form onSubmit={submit} className="mt-6 space-y-6">
                <Field label={t("common.labels.name")} error={errors.name}>
                    <Input
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoFocus
                        autoComplete="name"
                    />
                </Field>

                <Field label={t("common.labels.email")} error={errors.email}>
                    <Input
                        type="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="username"
                    />
                </Field>

                <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        {preview ? (
                            <img src={preview} alt={t("profile.info.preview")} className="h-full w-full object-cover" />
                        ) : (
                            <span className="text-lg font-semibold text-slate-600 dark:text-slate-300">
                                {user.name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                        )}
                    </div>
                    <div className="flex-1">
                        <Field label={t("common.labels.avatar")} error={errors.avatar}>
                            <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                        setData('avatar', file);
                                        setPreview(URL.createObjectURL(file));
                                    }
                                }}
                            />
                        </Field>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <Button type="submit" disabled={processing}>
                        {t("common.buttons.save")}
                    </Button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm text-slate-600 dark:text-slate-400">{t("common.labels.saved")}</p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
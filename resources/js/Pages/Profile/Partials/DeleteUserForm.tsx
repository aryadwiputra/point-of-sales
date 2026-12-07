import { useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Modal from '@/Components/UI/Modal';
import { useTranslation } from "react-i18next";

export default function DeleteUserForm({ className = '' }) {
    const { t } = useTranslation();
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef(null);

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);

        reset();
    };

    return (
        <section className={`space-y-6 ${className}`}>
            <header>
                <h2 className="text-lg font-medium text-slate-900 dark:text-white">{t("profile.deleteAccount.title")}</h2>

                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {t("profile.deleteAccount.description")}
                </p>
            </header>

            <Button variant="danger" onClick={confirmUserDeletion}>{t("profile.deleteAccount.title")}</Button>

            <Modal
                open={confirmingUserDeletion}
                onClose={closeModal}
                title={t("profile.deleteAccount.confirmTitle")}
                description={t("profile.deleteAccount.confirmDescription")}
                footer={
                    <>
                        <Button variant="secondary" onClick={closeModal} disabled={processing}>
                            {t("common.buttons.cancel")}
                        </Button>
                        <Button variant="danger" onClick={deleteUser} loading={processing}>
                            {t("profile.deleteAccount.title")}
                        </Button>
                    </>
                }
            >
                <form onSubmit={deleteUser}>
                    <Field label={t("common.labels.password")} error={errors.password}>
                        <Input
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoFocus
                            placeholder={t("common.labels.password")}
                        />
                    </Field>
                </form>
            </Modal>
        </section>
    );
}
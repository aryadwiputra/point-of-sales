import { useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import Button from '@/Themes/Modern/Components/UI/Button';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { useTranslation } from 'react-i18next';

export default function DeleteUserForm({ className = '' }) {
    const { t } = useTranslation();
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef(null);

    const { data, setData, delete: destroy, processing, reset, errors } = useForm({
        password: '',
    });

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        reset();
    };

    const deleteUser = (event) => {
        event.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: closeModal,
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    return (
        <section className={`space-y-6 ${className}`}>
            <header>
                <h2 className="text-lg font-medium text-[var(--m-text)]">{t('profile.deleteAccount.title')}</h2>
                <p className="mt-1 text-sm text-[var(--m-muted)]">{t('profile.deleteAccount.description')}</p>
            </header>

            <Button variant="danger" onClick={() => setConfirmingUserDeletion(true)}>
                {t('profile.deleteAccount.title')}
            </Button>

            <DialogShell
                open={confirmingUserDeletion}
                onClose={closeModal}
                title={t('profile.deleteAccount.confirmTitle')}
                description={t('profile.deleteAccount.confirmDescription')}
                footer={
                    <>
                        <Button variant="secondary" onClick={closeModal} disabled={processing}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button variant="danger" onClick={deleteUser} loading={processing}>
                            {t('profile.deleteAccount.title')}
                        </Button>
                    </>
                }
            >
                <form onSubmit={deleteUser}>
                    <Field label={t('common.labels.password')} error={errors.password}>
                        <Input
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(event) => setData('password', event.target.value)}
                            autoFocus
                            placeholder={t('common.labels.password')}
                        />
                    </Field>
                </form>
            </DialogShell>
        </section>
    );
}
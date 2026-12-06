import { useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Modal from '@/Components/UI/Modal';

export default function DeleteUserForm({ className = '' }) {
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
                <h2 className="text-lg font-medium text-slate-900 dark:text-white">Delete Account</h2>

                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Once your account is deleted, all of its resources and data will be permanently deleted. Before
                    deleting your account, please download any data or information that you wish to retain.
                </p>
            </header>

            <Button variant="danger" onClick={confirmUserDeletion}>Delete Account</Button>

            <Modal
                open={confirmingUserDeletion}
                onClose={closeModal}
                title="Are you sure you want to delete your account?"
                description="Once your account is deleted, all of its resources and data will be permanently deleted. Please enter your password to confirm you would like to permanently delete your account."
                footer={
                    <>
                        <Button variant="secondary" onClick={closeModal} disabled={processing}>
                            Cancel
                        </Button>
                        <Button variant="danger" onClick={deleteUser} loading={processing}>
                            Delete Account
                        </Button>
                    </>
                }
            >
                <form onSubmit={deleteUser}>
                    <Field label="Password" error={errors.password}>
                        <Input
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoFocus
                            placeholder="Password"
                        />
                    </Field>
                </form>
            </Modal>
        </section>
    );
}
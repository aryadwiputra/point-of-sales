import { useEffect } from 'react';
import { Head, useForm } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        return () => {
            reset('password', 'password_confirmation');
        };
    }, []);

    const submit = (e) => {
        e.preventDefault();

        post(route('password.store'));
    };

    return (
        <PublicLayout>
            <Head title="Reset Password" />

            <div className="mx-auto max-w-md px-4 py-12">
                <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reset Password</h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            Choose a new password for your account.
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-4">
                        <Field label="Email" error={errors.email}>
                            <Input
                                type="email"
                                name="email"
                                value={data.email}
                                autoComplete="username"
                                onChange={(e) => setData('email', e.target.value)}
                            />
                        </Field>

                        <Field label="Password" error={errors.password}>
                            <Input
                                type="password"
                                name="password"
                                value={data.password}
                                autoComplete="new-password"
                                autoFocus
                                onChange={(e) => setData('password', e.target.value)}
                            />
                        </Field>

                        <Field label="Confirm Password" error={errors.password_confirmation}>
                            <Input
                                type="password"
                                name="password_confirmation"
                                value={data.password_confirmation}
                                autoComplete="new-password"
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                            />
                        </Field>

                        <div className="flex items-center justify-end">
                            <Button type="submit" disabled={processing}>
                                Reset Password
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </PublicLayout>
    );
}
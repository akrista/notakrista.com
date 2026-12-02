import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import { FLUX_INPUT_CLASS, FLUX_PRIMARY_BTN_CLASS, PasswordInput } from '../../components/FluxPrimitives';
import AuthCardLayout from '../../layouts/AuthCardLayout';

interface ResetPasswordProps {
    token: string;
    email: string;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { data, setData, post, processing, errors } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/reset-password');
    };

    return (
        <AuthCardLayout
            title="Reset password"
            heading="Reset password"
            description="Please enter your new password below"
        >
            <form onSubmit={submit} className="flex flex-col gap-6">
                <div className="grid gap-2">
                    <label htmlFor="email" className="text-sm font-medium text-[var(--ink)]">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className={FLUX_INPUT_CLASS}
                    />
                    {errors.email && <p className="text-sm text-[var(--red)]">{errors.email}</p>}
                </div>

                <div className="grid gap-2">
                    <label htmlFor="password" className="text-sm font-medium text-[var(--ink)]">
                        Password
                    </label>
                    <PasswordInput
                        id="password"
                        required
                        autoFocus
                        autoComplete="new-password"
                        placeholder="Password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        error={errors.password}
                    />
                </div>

                <div className="grid gap-2">
                    <label htmlFor="password_confirmation" className="text-sm font-medium text-[var(--ink)]">
                        Confirm password
                    </label>
                    <PasswordInput
                        id="password_confirmation"
                        required
                        autoComplete="new-password"
                        placeholder="Confirm password"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                    />
                </div>

                <button type="submit" disabled={processing} className={`${FLUX_PRIMARY_BTN_CLASS} w-full`}>
                    {processing ? 'Resetting...' : 'Reset password'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

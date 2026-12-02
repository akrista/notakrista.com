import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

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
            description="Please enter your new password below."
        >
            <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="email" className="font-mono text-xs uppercase text-[var(--muted)]">
                        Email address
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.email && <span className="font-mono text-xs text-[var(--red)]">{errors.email}</span>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="password" className="font-mono text-xs uppercase text-[var(--muted)]">
                        New password
                    </label>
                    <input
                        id="password"
                        type="password"
                        required
                        autoFocus
                        autoComplete="new-password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.password && <span className="font-mono text-xs text-[var(--red)]">{errors.password}</span>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="password_confirmation" className="font-mono text-xs uppercase text-[var(--muted)]">
                        Confirm new password
                    </label>
                    <input
                        id="password_confirmation"
                        type="password"
                        required
                        autoComplete="new-password"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="focus-ring-signature mt-1 rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                    {processing ? 'Resetting...' : 'Reset password'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

import { Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import AuthCardLayout from '../../layouts/AuthCardLayout';

export default function ForgotPassword() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/forgot-password');
    };

    return (
        <AuthCardLayout
            title="Forgot password"
            heading="Forgot password"
            description="Enter your email address to receive a password reset link."
            footer={
                <span>
                    Or, return to{' '}
                    <Link href="/login" className="font-semibold text-[var(--primary)] hover:underline">
                        log in
                    </Link>
                </span>
            }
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
                        autoFocus
                        autoComplete="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.email && <span className="font-mono text-xs text-[var(--red)]">{errors.email}</span>}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="focus-ring-signature mt-1 rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                    {processing ? 'Sending link...' : 'Email password reset link'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

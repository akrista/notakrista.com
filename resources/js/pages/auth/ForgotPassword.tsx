import { Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import { FLUX_INPUT_CLASS, FLUX_PRIMARY_BTN_CLASS } from '../../components/FluxPrimitives';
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
            description="Enter your email to receive a password reset link"
            footer={
                <span>
                    Or, return to{' '}
                    <Link href="/login" className="font-medium text-[var(--ink)] underline underline-offset-4">
                        log in
                    </Link>
                </span>
            }
        >
            <form onSubmit={submit} className="flex flex-col gap-6">
                <div className="grid gap-2">
                    <label htmlFor="email" className="text-sm font-medium text-[var(--ink)]">
                        Email address
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        autoFocus
                        autoComplete="email"
                        placeholder="email@example.com"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className={FLUX_INPUT_CLASS}
                    />
                    {errors.email && <p className="text-sm text-[var(--red)]">{errors.email}</p>}
                </div>

                <button type="submit" disabled={processing} className={`${FLUX_PRIMARY_BTN_CLASS} w-full`}>
                    {processing ? 'Sending...' : 'Email password reset link'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

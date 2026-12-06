import { Link, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import {
    FLUX_INPUT_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    type HoneypotFieldsProp,
    HoneypotInputs,
    withHoneypotData,
} from '../../components/FluxPrimitives';
import AuthCardLayout from '../../layouts/AuthCardLayout';

interface ForgotPasswordProps {
    honeypot?: HoneypotFieldsProp | null;
}

export default function ForgotPassword({ honeypot }: ForgotPasswordProps) {
    const [trapValue, setTrapValue] = useState('');
    const { data, setData, transform, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        transform((formData) => withHoneypotData(formData, honeypot, trapValue));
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
                <HoneypotInputs honeypot={honeypot} value={trapValue} onChange={setTrapValue} />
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

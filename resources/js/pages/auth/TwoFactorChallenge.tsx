import { Link, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import AuthCardLayout from '../../layouts/AuthCardLayout';

export default function TwoFactorChallenge() {
    const [recoveryMode, setRecoveryMode] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        code: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/two-factor-challenge');
    };

    return (
        <AuthCardLayout
            title="Two-factor challenge"
            heading={recoveryMode ? 'Recovery code' : 'Authentication code'}
            description={
                recoveryMode
                    ? 'Please confirm access to your account by entering one of your emergency recovery codes.'
                    : 'Enter the authentication code provided by your authenticator application.'
            }
            footer={
                <div className="flex items-center justify-center gap-4">
                    <button
                        type="button"
                        onClick={() => {
                            setRecoveryMode((prev) => !prev);
                            setData('code', '');
                        }}
                        className="text-[var(--primary)] hover:underline"
                    >
                        {recoveryMode ? 'Use an authentication code' : 'Use a recovery code'}
                    </button>
                    <span>·</span>
                    <Link href="/login" className="text-[var(--muted)] hover:text-[var(--primary)]">
                        Back to login
                    </Link>
                </div>
            }
        >
            <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="code" className="font-mono text-xs uppercase text-[var(--muted)]">
                        {recoveryMode ? 'Recovery Code' : '6-Digit OTP Code'}
                    </label>
                    <input
                        id="code"
                        type="text"
                        required
                        autoFocus
                        autoComplete="one-time-code"
                        placeholder={recoveryMode ? 'XXXX-XXXX' : '123456'}
                        value={data.code}
                        onChange={(e) => setData('code', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm tracking-widest text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.code && <span className="font-mono text-xs text-[var(--red)]">{errors.code}</span>}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="focus-ring-signature mt-1 rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                    {processing ? 'Verifying...' : 'Continue'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

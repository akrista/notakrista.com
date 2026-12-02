import { Head, Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

export default function TwoFactorChallenge() {
    const { data, setData, post, processing, errors } = useForm({
        code: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/two-factor-challenge');
    };

    return (
        <>
            <Head title="Two-Factor Challenge · nk. studio" />

            <div className="transition-theme flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-[var(--ink)]">
                <div className="flex w-full max-w-sm flex-col gap-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8">
                    <div className="flex flex-col gap-1 border-b border-[var(--border)] pb-4">
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold text-[var(--primary)]">nk.</span>
                            <span className="font-mono text-sm text-[var(--muted)]">
                                2fa verification
                            </span>
                        </div>
                        <p className="font-mono text-xs text-[var(--muted)]">
                            Enter the 6-digit code from your authenticator app or a recovery code.
                        </p>
                    </div>

                    <form onSubmit={submit} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="code"
                                className="font-mono text-xs uppercase text-[var(--muted)]"
                            >
                                Authenticator or Recovery Code
                            </label>
                            <input
                                id="code"
                                type="text"
                                required
                                autoFocus
                                autoComplete="one-time-code"
                                placeholder="123456 or XXXXX-XXXXX"
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value)}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm tracking-widest text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                            />
                            {errors.code && (
                                <span className="font-mono text-xs text-[var(--red)]">
                                    {errors.code}
                                </span>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                            {processing ? 'Verifying...' : 'Verify & Continue'}
                        </button>
                    </form>

                    <div className="border-t border-[var(--border)] pt-3 text-center">
                        <Link
                            href="/admin/login"
                            className="font-mono text-xs text-[var(--muted)] hover:text-[var(--primary)]"
                        >
                            ← Back to login
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}

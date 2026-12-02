import { Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import AuthCardLayout from '../../layouts/AuthCardLayout';

interface TeamInvitationBanner {
    code: string;
    teamName: string;
    email: string;
}

interface LoginProps {
    teamInvitation?: TeamInvitationBanner | null;
}

export default function Login({ teamInvitation }: LoginProps) {
    const { data, setData, post, processing, errors } = useForm({
        email: teamInvitation?.email ?? '',
        password: '',
        remember: true,
        invitation: teamInvitation?.code ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    const registerHref = teamInvitation
        ? `/register?invitation=${encodeURIComponent(teamInvitation.code)}`
        : '/register';

    return (
        <AuthCardLayout
            title="Log in"
            heading="Log in to your account"
            description="Enter your email or username and password below to sign in."
            footer={
                <div className="flex flex-col gap-2">
                    <span>
                        Don&apos;t have an account?{' '}
                        <Link href={registerHref} className="font-semibold text-[var(--primary)] hover:underline">
                            Sign up
                        </Link>
                    </span>
                    <Link href="/" className="text-[var(--muted)] hover:text-[var(--primary)]">
                        ← Back to public bench
                    </Link>
                </div>
            }
        >
            {teamInvitation && (
                <div className="rounded-md border border-[var(--primary)] bg-[color-mix(in_oklch,var(--primary)_12%,transparent)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink)]">
                    You&apos;ve been invited to join <strong>{teamInvitation.teamName}</strong>. Log in as{' '}
                    <strong>{teamInvitation.email}</strong> to accept.
                </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="email" className="font-mono text-xs uppercase text-[var(--muted)]">
                        Email or Username
                    </label>
                    <input
                        id="email"
                        type="text"
                        required
                        autoFocus
                        autoComplete="username"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.email && <span className="font-mono text-xs text-[var(--red)]">{errors.email}</span>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                        <label htmlFor="password" className="font-mono text-xs uppercase text-[var(--muted)]">
                            Password
                        </label>
                        <Link
                            href="/forgot-password"
                            className="font-mono text-xs text-[var(--primary)] hover:underline"
                        >
                            Forgot password?
                        </Link>
                    </div>
                    <input
                        id="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.password && <span className="font-mono text-xs text-[var(--red)]">{errors.password}</span>}
                </div>

                <label className="flex items-center gap-2 font-mono text-xs text-[var(--muted)]">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="accent-[var(--primary)]"
                    />
                    <span>Remember me</span>
                </label>

                <button
                    type="submit"
                    disabled={processing}
                    className="focus-ring-signature mt-1 rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                    {processing ? 'Logging in...' : 'Log in'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

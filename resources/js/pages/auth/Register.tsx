import { Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import AuthCardLayout from '../../layouts/AuthCardLayout';

interface TeamInvitationBanner {
    code: string;
    teamName: string;
    email: string;
}

interface RegisterProps {
    teamInvitation?: TeamInvitationBanner | null;
}

export default function Register({ teamInvitation }: RegisterProps) {
    const { data, setData, post, processing, errors } = useForm({
        username: '',
        firstname: '',
        lastname: '',
        email: teamInvitation?.email ?? '',
        password: '',
        password_confirmation: '',
        invitation: teamInvitation?.code ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    const loginHref = teamInvitation ? `/login?invitation=${encodeURIComponent(teamInvitation.code)}` : '/login';

    return (
        <AuthCardLayout
            title="Create an account"
            heading="Create an account"
            description="Enter your details below to create your account and personal team."
            footer={
                <span>
                    Already have an account?{' '}
                    <Link href={loginHref} className="font-semibold text-[var(--primary)] hover:underline">
                        Log in
                    </Link>
                </span>
            }
        >
            {teamInvitation && (
                <div className="rounded-md border border-[var(--primary)] bg-[color-mix(in_oklch,var(--primary)_12%,transparent)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink)]">
                    Registering to join <strong>{teamInvitation.teamName}</strong>.
                </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="username" className="font-mono text-xs uppercase text-[var(--muted)]">
                        Username
                    </label>
                    <input
                        id="username"
                        type="text"
                        required
                        autoFocus
                        autoComplete="username"
                        value={data.username}
                        onChange={(e) => setData('username', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.username && <span className="font-mono text-xs text-[var(--red)]">{errors.username}</span>}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="firstname" className="font-mono text-xs uppercase text-[var(--muted)]">
                            First name
                        </label>
                        <input
                            id="firstname"
                            type="text"
                            required
                            autoComplete="given-name"
                            value={data.firstname}
                            onChange={(e) => setData('firstname', e.target.value)}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                        />
                        {errors.firstname && (
                            <span className="font-mono text-xs text-[var(--red)]">{errors.firstname}</span>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="lastname" className="font-mono text-xs uppercase text-[var(--muted)]">
                            Last name
                        </label>
                        <input
                            id="lastname"
                            type="text"
                            required
                            autoComplete="family-name"
                            value={data.lastname}
                            onChange={(e) => setData('lastname', e.target.value)}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                        />
                        {errors.lastname && (
                            <span className="font-mono text-xs text-[var(--red)]">{errors.lastname}</span>
                        )}
                    </div>
                </div>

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
                        Password
                    </label>
                    <input
                        id="password"
                        type="password"
                        required
                        autoComplete="new-password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                    />
                    {errors.password && <span className="font-mono text-xs text-[var(--red)]">{errors.password}</span>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="password_confirmation" className="font-mono text-xs uppercase text-[var(--muted)]">
                        Confirm password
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
                    {processing ? 'Creating account...' : 'Create account'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

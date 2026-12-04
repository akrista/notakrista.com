import { Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import {
    FLUX_INPUT_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    InfoCircleIcon,
    PasswordInput,
} from '../../components/FluxPrimitives';
import { PasskeyVerify } from '../../components/PasskeyControls';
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
        remember: false,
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
            description="Enter your email or username and password below to log in"
            footer={
                <span>
                    Don&apos;t have an account?{' '}
                    <Link href={registerHref} className="font-medium text-[var(--ink)] underline underline-offset-4">
                        Sign up
                    </Link>
                </span>
            }
        >
            {teamInvitation && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[var(--blue)]/40 bg-[color-mix(in_oklch,var(--blue)_12%,transparent)] px-3.5 py-3 text-sm text-[var(--ink)]">
                    <InfoCircleIcon className="mt-0.5 size-4 shrink-0 text-[var(--blue)]" />
                    <span>Log in to join the &ldquo;{teamInvitation.teamName}&rdquo; team.</span>
                </div>
            )}

            <PasskeyVerify remember={data.remember} invitation={data.invitation} />

            <form onSubmit={submit} className="flex flex-col gap-6">
                <div className="grid gap-2">
                    <label htmlFor="email" className="text-sm font-medium text-[var(--ink)]">
                        Email address or Username
                    </label>
                    <input
                        id="email"
                        type="text"
                        required
                        autoFocus
                        autoComplete="username"
                        placeholder="email@example.com or username"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className={FLUX_INPUT_CLASS}
                    />
                    {errors.email && <p className="text-sm text-[var(--red)]">{errors.email}</p>}
                </div>

                <div className="grid gap-2">
                    <div className="flex items-center justify-between">
                        <label htmlFor="password" className="text-sm font-medium text-[var(--ink)]">
                            Password
                        </label>
                        <Link
                            href="/forgot-password"
                            className="text-sm text-[var(--ink)] underline underline-offset-4"
                        >
                            Forgot your password?
                        </Link>
                    </div>
                    <PasswordInput
                        id="password"
                        required
                        autoComplete="current-password"
                        placeholder="Password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        error={errors.password}
                    />
                </div>

                <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--ink)]">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="size-4 rounded border-[var(--border)] accent-[var(--primary)]"
                    />
                    <span>Remember me</span>
                </label>

                <button type="submit" disabled={processing} className={`${FLUX_PRIMARY_BTN_CLASS} w-full`}>
                    {processing ? 'Logging in...' : 'Log in'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

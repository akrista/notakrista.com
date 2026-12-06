import { Link, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import {
    FLUX_INPUT_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    type HoneypotFieldsProp,
    HoneypotInputs,
    InfoCircleIcon,
    PasswordInput,
    withHoneypotData,
} from '../../components/FluxPrimitives';
import AuthCardLayout from '../../layouts/AuthCardLayout';

interface TeamInvitationBanner {
    code: string;
    teamName: string;
    email: string;
}

interface RegisterProps {
    teamInvitation?: TeamInvitationBanner | null;
    honeypot?: HoneypotFieldsProp | null;
}

export default function Register({ teamInvitation, honeypot }: RegisterProps) {
    const [trapValue, setTrapValue] = useState('');
    const { data, setData, transform, post, processing, errors } = useForm({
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
        transform((formData) => withHoneypotData(formData, honeypot, trapValue));
        post('/register');
    };

    const loginHref = teamInvitation ? `/login?invitation=${encodeURIComponent(teamInvitation.code)}` : '/login';

    return (
        <AuthCardLayout
            title="Register"
            heading="Create an account"
            description="Enter your details below to create your account"
            footer={
                <span>
                    Already have an account?{' '}
                    <Link href={loginHref} className="font-medium text-[var(--ink)] underline underline-offset-4">
                        Log in
                    </Link>
                </span>
            }
        >
            {teamInvitation && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[var(--blue)]/40 bg-[color-mix(in_oklch,var(--blue)_12%,transparent)] px-3.5 py-3 text-sm text-[var(--ink)]">
                    <InfoCircleIcon className="mt-0.5 size-4 shrink-0 text-[var(--blue)]" />
                    <span>Register to join the &ldquo;{teamInvitation.teamName}&rdquo; team.</span>
                </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-6">
                <HoneypotInputs honeypot={honeypot} value={trapValue} onChange={setTrapValue} />
                <div className="grid gap-2">
                    <label htmlFor="username" className="text-sm font-medium text-[var(--ink)]">
                        Username
                    </label>
                    <input
                        id="username"
                        type="text"
                        required
                        autoFocus
                        autoComplete="username"
                        placeholder="johndoe"
                        value={data.username}
                        onChange={(e) => setData('username', e.target.value)}
                        className={FLUX_INPUT_CLASS}
                    />
                    {errors.username && <p className="text-sm text-[var(--red)]">{errors.username}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <label htmlFor="firstname" className="text-sm font-medium text-[var(--ink)]">
                            First name
                        </label>
                        <input
                            id="firstname"
                            type="text"
                            required
                            autoComplete="given-name"
                            placeholder="John"
                            value={data.firstname}
                            onChange={(e) => setData('firstname', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {errors.firstname && <p className="text-sm text-[var(--red)]">{errors.firstname}</p>}
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="lastname" className="text-sm font-medium text-[var(--ink)]">
                            Last name
                        </label>
                        <input
                            id="lastname"
                            type="text"
                            required
                            autoComplete="family-name"
                            placeholder="Doe"
                            value={data.lastname}
                            onChange={(e) => setData('lastname', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {errors.lastname && <p className="text-sm text-[var(--red)]">{errors.lastname}</p>}
                    </div>
                </div>

                <div className="grid gap-2">
                    <label htmlFor="email" className="text-sm font-medium text-[var(--ink)]">
                        Email address
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="email@example.com"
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
                    {processing ? 'Creating account...' : 'Create account'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

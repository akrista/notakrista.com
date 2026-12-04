import { Head, router, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import { type SharedUser } from '../../layouts/AdminLayout';

interface ProfileProps {
    profile: SharedUser;
    twoFactor: {
        enabled: boolean;
        pendingSecret: string | null;
        otpauthUri: string | null;
        recoveryCount: number;
        revealedRecoveryCodes: string[] | null;
    };
}

export default function Profile({ profile, twoFactor }: ProfileProps) {
    const profileForm = useForm<{
        name: string;
        username: string;
        firstname: string;
        lastname: string;
        email: string;
        avatar_file: File | null;
        remove_avatar: boolean;
    }>({
        name: profile.name,
        username: profile.username ?? '',
        firstname: profile.firstname ?? '',
        lastname: profile.lastname ?? '',
        email: profile.email,
        avatar_file: null,
        remove_avatar: false,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const totpForm = useForm({
        code: '',
    });

    const submitProfile = (e: FormEvent) => {
        e.preventDefault();
        profileForm.post('/admin/profile', {
            forceFormData: true,
            onSuccess: () => {
                profileForm.setData('avatar_file', null);
                profileForm.setData('remove_avatar', false);
            },
        });
    };

    const submitPassword = (e: FormEvent) => {
        e.preventDefault();
        passwordForm.post('/admin/profile/password', {
            onSuccess: () => passwordForm.reset(),
        });
    };

    const submitTotpConfirm = (e: FormEvent) => {
        e.preventDefault();
        totpForm.post('/admin/profile/two-factor/confirm', {
            onSuccess: () => totpForm.reset(),
        });
    };

    return (
        <>
            <Head title="Profile & Security · nk. studio" />

            <div className="flex flex-col gap-8">
                <div className="border-b border-[var(--border)] pb-4">
                    <span className="text-label text-[var(--muted)]">Account Security</span>
                    <h1 className="text-headline text-[var(--ink)]">Profile & Two-Factor Auth</h1>
                </div>

                {/* Identity Form */}
                <form
                    onSubmit={submitProfile}
                    className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                    <h2 className="text-title text-[var(--ink)]">Profile Details</h2>
                    <div className="flex flex-wrap items-center gap-4 border-b border-[var(--border)] pb-4">
                        {profile.avatar_url && !profileForm.data.remove_avatar ? (
                            <img
                                src={profile.avatar_url}
                                alt={profile.name}
                                className="h-14 w-14 rounded-full border border-[var(--border)] object-cover"
                            />
                        ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)] font-mono text-sm font-semibold text-[var(--primary)]">
                                {profile.initials ?? profile.name.slice(0, 2).toUpperCase()}
                            </div>
                        )}
                        <div className="flex flex-col gap-1.5 font-mono text-xs text-[var(--muted)]">
                            <span>Avatar Image (PNG, JPEG, WebP, GIF, AVIF · max 5 MB)</span>
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                                onChange={(e) => {
                                    profileForm.setData('avatar_file', e.target.files?.[0] ?? null);
                                    if (e.target.files?.[0]) {
                                        profileForm.setData('remove_avatar', false);
                                    }
                                }}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                            />
                            {profileForm.errors.avatar_file && (
                                <span className="text-[var(--red)]">{profileForm.errors.avatar_file}</span>
                            )}
                            {profile.avatar_url && (
                                <label className="inline-flex items-center gap-2 text-[var(--red)]">
                                    <input
                                        type="checkbox"
                                        checked={profileForm.data.remove_avatar}
                                        onChange={(e) => profileForm.setData('remove_avatar', e.target.checked)}
                                    />
                                    Remove current avatar
                                </label>
                            )}
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                            Display Name
                            <input
                                type="text"
                                required
                                value={profileForm.data.name}
                                onChange={(e) => profileForm.setData('name', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                            {profileForm.errors.name && (
                                <span className="text-[var(--red)]">{profileForm.errors.name}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                            Username
                            <input
                                type="text"
                                value={profileForm.data.username}
                                onChange={(e) => profileForm.setData('username', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                            {profileForm.errors.username && (
                                <span className="text-[var(--red)]">{profileForm.errors.username}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                            First Name
                            <input
                                type="text"
                                value={profileForm.data.firstname}
                                onChange={(e) => profileForm.setData('firstname', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                        </label>

                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                            Last Name
                            <input
                                type="text"
                                value={profileForm.data.lastname}
                                onChange={(e) => profileForm.setData('lastname', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                        </label>

                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)] sm:col-span-2">
                            Email Address
                            <input
                                type="email"
                                required
                                value={profileForm.data.email}
                                onChange={(e) => profileForm.setData('email', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                            {profileForm.errors.email && (
                                <span className="text-[var(--red)]">{profileForm.errors.email}</span>
                            )}
                        </label>
                    </div>
                    <div>
                        <button
                            type="submit"
                            disabled={profileForm.processing}
                            className="focus-ring-signature rounded bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                        >
                            Save Profile
                        </button>
                    </div>
                </form>

                {/* Password Rotation */}
                <form
                    onSubmit={submitPassword}
                    className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                    <div>
                        <h2 className="text-title text-[var(--ink)]">Change Password</h2>
                        <p className="font-mono text-xs text-[var(--muted)]">
                            Rotating your password keeps this browser signed in and invalidates all other active
                            sessions.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                            Current Password
                            <input
                                type="password"
                                required
                                value={passwordForm.data.current_password}
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                            {passwordForm.errors.current_password && (
                                <span className="text-[var(--red)]">{passwordForm.errors.current_password}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                            New Password
                            <input
                                type="password"
                                required
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                            {passwordForm.errors.password && (
                                <span className="text-[var(--red)]">{passwordForm.errors.password}</span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                            Confirm Password
                            <input
                                type="password"
                                required
                                value={passwordForm.data.password_confirmation}
                                onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                            />
                        </label>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="focus-ring-signature rounded bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                        >
                            Update Password
                        </button>
                    </div>
                </form>

                {/* TOTP Two-Factor Authentication */}
                <div className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <h2 className="text-title text-[var(--ink)]">Authenticator App (TOTP 2FA)</h2>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                RFC 6238 6-digit time-based codes + encrypted single-use recovery codes.
                            </p>
                        </div>
                        <span
                            className={`rounded border px-2.5 py-0.5 font-mono text-xs uppercase ${
                                twoFactor.enabled
                                    ? 'border-[var(--accent)] text-[var(--accent)]'
                                    : 'border-[var(--border)] text-[var(--muted)]'
                            }`}
                        >
                            {twoFactor.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                    </div>

                    {twoFactor.revealedRecoveryCodes && (
                        <div className="flex flex-col gap-2 rounded-md border border-[var(--yellow)] bg-[color-mix(in_oklch,var(--yellow)_12%,transparent)] p-4">
                            <span className="font-mono text-xs font-bold text-[var(--yellow)]">
                                Save your recovery codes now — they are only shown once:
                            </span>
                            <div className="grid grid-cols-2 gap-2 font-mono text-xs text-[var(--ink)] sm:grid-cols-4">
                                {twoFactor.revealedRecoveryCodes.map((code) => (
                                    <code
                                        key={code}
                                        className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-center"
                                    >
                                        {code}
                                    </code>
                                ))}
                            </div>
                        </div>
                    )}

                    {!twoFactor.enabled && !twoFactor.pendingSecret && (
                        <div>
                            <button
                                type="button"
                                onClick={() => router.post('/admin/profile/two-factor/enable')}
                                className="focus-ring-signature rounded bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                            >
                                Set Up Authenticator App
                            </button>
                        </div>
                    )}

                    {!twoFactor.enabled && twoFactor.pendingSecret && (
                        <form onSubmit={submitTotpConfirm} className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2 rounded border border-[var(--border)] bg-[var(--surface-raised)] p-4 font-mono text-xs">
                                <span className="text-[var(--muted)]">Manual Setup Key (Base32):</span>
                                <code className="select-all text-sm font-bold tracking-wider text-[var(--primary)]">
                                    {twoFactor.pendingSecret}
                                </code>
                                {twoFactor.otpauthUri && (
                                    <span className="break-all text-[10px] text-[var(--muted)]">
                                        URI: {twoFactor.otpauthUri}
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap items-end gap-3">
                                <label className="flex flex-col gap-1 font-mono text-xs text-[var(--muted)]">
                                    Confirm 6-Digit Code
                                    <input
                                        type="text"
                                        required
                                        placeholder="123456"
                                        value={totpForm.data.code}
                                        onChange={(e) => totpForm.setData('code', e.target.value)}
                                        className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--ink)]"
                                    />
                                </label>
                                <button
                                    type="submit"
                                    disabled={totpForm.processing}
                                    className="focus-ring-signature rounded bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                                >
                                    Confirm & Enable 2FA
                                </button>
                            </div>
                            {totpForm.errors.code && (
                                <span className="font-mono text-xs text-[var(--red)]">{totpForm.errors.code}</span>
                            )}
                        </form>
                    )}

                    {twoFactor.enabled && (
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-xs text-[var(--muted)]">
                                Remaining recovery codes:{' '}
                                <strong className="text-[var(--ink)]">{twoFactor.recoveryCount}</strong>
                            </span>
                            <button
                                type="button"
                                onClick={() => router.post('/admin/profile/two-factor/recovery-codes')}
                                className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                            >
                                Regenerate Recovery Codes
                            </button>
                            <button
                                type="button"
                                onClick={() => router.post('/admin/profile/two-factor/disable')}
                                className="focus-ring-signature rounded border border-[var(--red)] px-3 py-1.5 font-mono text-xs text-[var(--red)] hover:bg-[var(--red)] hover:text-white"
                            >
                                Disable 2FA
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

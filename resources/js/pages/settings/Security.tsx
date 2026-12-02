import { Head, router, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import SettingsLayout from '../../layouts/SettingsLayout';

interface SecurityProps {
    twoFactor: {
        enabled: boolean;
        pendingSecret: string | null;
        otpauthUri: string | null;
        recoveryCount: number;
        revealedRecoveryCodes: string[] | null;
    };
}

export default function Security({ twoFactor }: SecurityProps) {
    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const totpForm = useForm({
        code: '',
    });

    const submitPassword = (e: FormEvent) => {
        e.preventDefault();
        passwordForm.post('/settings/security/password', {
            onSuccess: () => passwordForm.reset(),
        });
    };

    const submitTotpConfirm = (e: FormEvent) => {
        e.preventDefault();
        totpForm.post('/settings/security/two-factor/confirm', {
            onSuccess: () => totpForm.reset(),
        });
    };

    return (
        <>
            <Head title="Security settings" />

            <SettingsLayout
                heading="Security"
                subheading="Manage your password and two-factor authentication settings."
            >
                {/* Password Form */}
                <form
                    onSubmit={submitPassword}
                    className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                    <div className="flex flex-col gap-1">
                        <h3 className="text-sm font-semibold text-[var(--ink)]">Update password</h3>
                        <p className="font-mono text-xs text-[var(--muted)]">
                            Ensure your account uses a strong, random password to stay secure.
                        </p>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="current_password" className="font-mono text-xs uppercase text-[var(--muted)]">
                            Current password
                        </label>
                        <input
                            id="current_password"
                            type="password"
                            required
                            autoComplete="current-password"
                            value={passwordForm.data.current_password}
                            onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                        />
                        {passwordForm.errors.current_password && (
                            <span className="font-mono text-xs text-[var(--red)]">
                                {passwordForm.errors.current_password}
                            </span>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="password" className="font-mono text-xs uppercase text-[var(--muted)]">
                                New password
                            </label>
                            <input
                                id="password"
                                type="password"
                                required
                                autoComplete="new-password"
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                            />
                            {passwordForm.errors.password && (
                                <span className="font-mono text-xs text-[var(--red)]">
                                    {passwordForm.errors.password}
                                </span>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="password_confirmation"
                                className="font-mono text-xs uppercase text-[var(--muted)]"
                            >
                                Confirm password
                            </label>
                            <input
                                id="password_confirmation"
                                type="password"
                                required
                                autoComplete="new-password"
                                value={passwordForm.data.password_confirmation}
                                onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] disabled:opacity-50"
                        >
                            {passwordForm.processing ? 'Updating...' : 'Save password'}
                        </button>
                    </div>
                </form>

                {/* Two-Factor Authentication */}
                <div className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex flex-col gap-1">
                            <h3 className="text-sm font-semibold text-[var(--ink)]">Two-factor authentication</h3>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Add additional security to your account using TOTP two-factor authentication.
                            </p>
                        </div>
                        <span
                            className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                                twoFactor.enabled
                                    ? 'border-[var(--accent)] text-[var(--accent)]'
                                    : 'border-[var(--border)] text-[var(--muted)]'
                            }`}
                        >
                            {twoFactor.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                    </div>

                    {!twoFactor.enabled && !twoFactor.pendingSecret && (
                        <div>
                            <button
                                type="button"
                                onClick={() => router.post('/settings/security/two-factor/enable')}
                                className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)]"
                            >
                                Enable 2FA
                            </button>
                        </div>
                    )}

                    {!twoFactor.enabled && twoFactor.pendingSecret && (
                        <form
                            onSubmit={submitTotpConfirm}
                            className="flex flex-col gap-4 border-t border-[var(--border)] pt-4"
                        >
                            <div className="flex flex-col gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-4 font-mono text-xs">
                                <span className="uppercase text-[var(--muted)]">Manual setup key</span>
                                <code className="break-all text-sm font-semibold text-[var(--primary)]">
                                    {twoFactor.pendingSecret}
                                </code>
                                {twoFactor.otpauthUri && (
                                    <span className="break-all text-[11px] text-[var(--muted)]">
                                        URI: {twoFactor.otpauthUri}
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label htmlFor="totp-code" className="font-mono text-xs uppercase text-[var(--muted)]">
                                    Confirm 6-digit authenticator code
                                </label>
                                <input
                                    id="totp-code"
                                    type="text"
                                    required
                                    placeholder="123456"
                                    value={totpForm.data.code}
                                    onChange={(e) => totpForm.setData('code', e.target.value)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm tracking-widest text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                />
                                {totpForm.errors.code && (
                                    <span className="font-mono text-xs text-[var(--red)]">{totpForm.errors.code}</span>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="submit"
                                    disabled={totpForm.processing}
                                    className="rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] disabled:opacity-50"
                                >
                                    {totpForm.processing ? 'Confirming...' : 'Confirm & activate'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.post('/settings/security/two-factor/disable')}
                                    className="rounded-md border border-[var(--border)] px-3 py-2 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}

                    {twoFactor.revealedRecoveryCodes && twoFactor.revealedRecoveryCodes.length > 0 && (
                        <div className="flex flex-col gap-2 rounded-md border border-[var(--accent)] bg-[var(--surface-raised)] p-4">
                            <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                                Save these single-use recovery codes in a password manager:
                            </span>
                            <div className="grid grid-cols-2 gap-2 font-mono text-xs text-[var(--ink)]">
                                {twoFactor.revealedRecoveryCodes.map((code) => (
                                    <code key={code} className="rounded bg-[var(--surface)] px-2 py-1">
                                        {code}
                                    </code>
                                ))}
                            </div>
                        </div>
                    )}

                    {twoFactor.enabled && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                            <span className="font-mono text-xs text-[var(--muted)]">
                                Remaining recovery codes: <strong>{twoFactor.recoveryCount}</strong>
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => router.post('/settings/security/two-factor/recovery-codes')}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                                >
                                    Regenerate recovery codes
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.post('/settings/security/two-factor/disable')}
                                    className="rounded-md border border-[var(--red)] px-3 py-1.5 font-mono text-xs text-[var(--red)] hover:bg-[color-mix(in_oklch,var(--red)_14%,transparent)]"
                                >
                                    Disable 2FA
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </SettingsLayout>
        </>
    );
}

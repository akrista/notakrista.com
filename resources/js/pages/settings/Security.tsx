import { Head, router, useForm } from '@inertiajs/react';
import { type FormEvent, useEffect, useState } from 'react';

import {
    ArrowPathIcon,
    CheckIcon,
    ClipboardIcon,
    EyeIcon,
    EyeSlashIcon,
    FLUX_DANGER_BTN_CLASS,
    FLUX_FILLED_BTN_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    FluxModal,
    LockClosedIcon,
    OtpSixInput,
    PasswordInput,
    QrCodeIcon,
} from '../../components/FluxPrimitives';
import { KeyIcon, PasskeyRegistration, TrashIcon } from '../../components/PasskeyControls';
import SettingsLayout from '../../layouts/SettingsLayout';

interface PasskeyRow {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
}

interface SecurityProps {
    twoFactor: {
        enabled: boolean;
        pendingSecret: string | null;
        otpauthUri: string | null;
        qrCodeSvg?: string | null;
        recoveryCount: number;
        revealedRecoveryCodes: string[] | null;
        recoveryCodes?: string[];
    };
    passkeys?: PasskeyRow[];
}

export default function Security({ twoFactor, passkeys = [] }: SecurityProps) {
    const [setupStep, setSetupStep] = useState<'qr' | 'verify'>('qr');
    const [copiedKey, setCopiedKey] = useState(false);
    const [showCodes, setShowCodes] = useState(Boolean(twoFactor.revealedRecoveryCodes?.length));
    const [deletingPasskey, setDeletingPasskey] = useState<PasskeyRow | null>(null);
    const [deletingBusy, setDeletingBusy] = useState(false);

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const totpForm = useForm({
        code: '',
    });

    useEffect(() => {
        if (twoFactor.revealedRecoveryCodes && twoFactor.revealedRecoveryCodes.length > 0) {
            setShowCodes(true);
        }
    }, [twoFactor.revealedRecoveryCodes]);

    const submitPassword = (e: FormEvent) => {
        e.preventDefault();
        passwordForm.post('/settings/security/password', {
            onSuccess: () => passwordForm.reset(),
        });
    };

    const submitTotpConfirm = (e: FormEvent) => {
        e.preventDefault();
        totpForm.post('/settings/security/two-factor/confirm', {
            onSuccess: () => {
                totpForm.reset();
                setSetupStep('qr');
            },
        });
    };

    const copySetupKey = () => {
        if (!twoFactor.pendingSecret || typeof navigator === 'undefined') {
            return;
        }
        void navigator.clipboard.writeText(twoFactor.pendingSecret);
        setCopiedKey(true);
        window.setTimeout(() => setCopiedKey(false), 1800);
    };

    const closeSetupModal = () => {
        setSetupStep('qr');
        router.post('/settings/security/two-factor/disable');
    };

    const codesList = twoFactor.revealedRecoveryCodes ?? twoFactor.recoveryCodes ?? [];

    return (
        <>
            <Head title="Security settings" />

            <SettingsLayout
                heading="Update password"
                subheading="Ensure your account is using a long, random password to stay secure"
            >
                {/* Update Password Form */}
                <form onSubmit={submitPassword} className="mt-6 space-y-6">
                    <div className="grid gap-2">
                        <label htmlFor="current_password" className="text-sm font-medium text-[var(--ink)]">
                            Current password
                        </label>
                        <PasswordInput
                            id="current_password"
                            required
                            autoComplete="current-password"
                            value={passwordForm.data.current_password}
                            onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                            error={passwordForm.errors.current_password}
                        />
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="password" className="text-sm font-medium text-[var(--ink)]">
                            New password
                        </label>
                        <PasswordInput
                            id="password"
                            required
                            autoComplete="new-password"
                            value={passwordForm.data.password}
                            onChange={(e) => passwordForm.setData('password', e.target.value)}
                            error={passwordForm.errors.password}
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
                            value={passwordForm.data.password_confirmation}
                            onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                        />
                    </div>

                    <div className="flex items-center gap-4">
                        <button type="submit" disabled={passwordForm.processing} className={FLUX_PRIMARY_BTN_CLASS}>
                            {passwordForm.processing ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>

                {/* Two-Factor Authentication Section */}
                <section className="mt-12 space-y-6">
                    <div>
                        <h3 className="text-lg font-medium text-[var(--ink)]">Two-factor authentication</h3>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Manage your two-factor authentication settings
                        </p>
                    </div>

                    {!twoFactor.enabled ? (
                        <div className="space-y-4">
                            <p className="text-sm text-[var(--muted)]">
                                When you enable two-factor authentication, you will be prompted for a secure pin during
                                login. This pin can be retrieved from a TOTP-supported application on your phone.
                            </p>

                            <button
                                type="button"
                                onClick={() => {
                                    setSetupStep('qr');
                                    router.post('/settings/security/two-factor/enable');
                                }}
                                className={FLUX_PRIMARY_BTN_CLASS}
                            >
                                Enable 2FA
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <p className="text-sm text-[var(--muted)]">
                                With two-factor authentication enabled, you will be prompted for a secure, random pin
                                during login, which you can retrieve from the TOTP-supported application on your phone.
                            </p>

                            <div>
                                <button
                                    type="button"
                                    onClick={() => router.post('/settings/security/two-factor/disable')}
                                    className={FLUX_DANGER_BTN_CLASS}
                                >
                                    Disable 2FA
                                </button>
                            </div>

                            {/* 2FA Recovery Codes Box */}
                            <div className="space-y-4 rounded-xl border border-[var(--border)] bg-white/50 p-5 dark:bg-white/[4%]">
                                <div className="flex items-center gap-2">
                                    <LockClosedIcon className="size-4 text-[var(--muted)]" />
                                    <h4 className="text-sm font-medium text-[var(--ink)]">2FA recovery codes</h4>
                                </div>
                                <p className="text-xs leading-relaxed text-[var(--muted)]">
                                    Recovery codes let you regain access if you lose your 2FA device. Store them in a
                                    secure password manager.
                                </p>

                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowCodes((prev) => !prev)}
                                        className={FLUX_FILLED_BTN_CLASS}
                                    >
                                        {showCodes ? (
                                            <>
                                                <EyeSlashIcon className="size-4" />
                                                <span>Hide recovery codes</span>
                                            </>
                                        ) : (
                                            <>
                                                <EyeIcon className="size-4" />
                                                <span>View recovery codes</span>
                                            </>
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => router.post('/settings/security/two-factor/recovery-codes')}
                                        className={FLUX_FILLED_BTN_CLASS}
                                    >
                                        <ArrowPathIcon className="size-4" />
                                        <span>Regenerate codes</span>
                                    </button>
                                </div>

                                {showCodes && codesList.length > 0 && (
                                    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs text-[var(--ink)]">
                                        <div className="grid gap-1.5">
                                            {codesList.map((code) => (
                                                <div key={code}>{code}</div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </section>

                {/* Passkeys Section */}
                <section className="mt-12 space-y-6">
                    <div>
                        <h3 className="text-lg font-medium text-[var(--ink)]">Passkeys</h3>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Manage your passkeys for passwordless sign-in
                        </p>
                    </div>

                    <div className="space-y-6 text-sm">
                        <div className="overflow-hidden rounded-lg border border-[var(--border)]">
                            {passkeys.length > 0 ? (
                                passkeys.map((passkey, index) => (
                                    <div
                                        key={passkey.id}
                                        className={`flex items-center justify-between p-4 ${
                                            index < passkeys.length - 1 ? 'border-b border-[var(--border)]' : ''
                                        }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-black/[5%] dark:bg-white/10">
                                                <KeyIcon className="size-5 text-[var(--muted)]" />
                                            </div>
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2.5">
                                                    <p className="font-medium tracking-tight text-[var(--ink)]">
                                                        {passkey.name}
                                                    </p>
                                                    {passkey.authenticator && (
                                                        <span className="rounded-md border border-[var(--border)] bg-black/[4%] px-2 py-0.5 text-xs font-medium text-[var(--muted)] dark:bg-white/10">
                                                            {passkey.authenticator}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-[var(--muted)]">
                                                    Added {passkey.created_at_diff}
                                                    {passkey.last_used_at_diff && (
                                                        <>
                                                            <span className="mx-1 opacity-50">/</span>
                                                            Last used {passkey.last_used_at_diff}
                                                        </>
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            aria-label={`Remove passkey ${passkey.name}`}
                                            onClick={() => setDeletingPasskey(passkey)}
                                            className="focus-ring-signature inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--red)] transition-colors hover:bg-[var(--red)]/10"
                                        >
                                            <TrashIcon className="size-4" />
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center">
                                    <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-black/[5%] dark:bg-white/10">
                                        <KeyIcon className="size-7 text-[var(--muted)]" />
                                    </div>
                                    <p className="font-medium text-[var(--ink)]">No passkeys yet</p>
                                    <p className="mt-1 text-sm text-[var(--muted)]">
                                        Add a passkey to sign in without a password
                                    </p>
                                </div>
                            )}
                        </div>

                        <PasskeyRegistration />
                    </div>
                </section>
            </SettingsLayout>

            {/* Remove Passkey Confirmation Modal */}
            <FluxModal
                open={Boolean(deletingPasskey)}
                onClose={() => {
                    if (!deletingBusy) {
                        setDeletingPasskey(null);
                    }
                }}
                maxWidthClass="max-w-md"
            >
                <div className="space-y-6">
                    <div className="space-y-2">
                        <h2 className="text-lg font-medium text-[var(--ink)]">Remove passkey</h2>
                        <p className="text-sm text-[var(--muted)]">
                            Are you sure you want to remove the passkey &ldquo;{deletingPasskey?.name}&rdquo;? You will
                            no longer be able to use it to sign in.
                        </p>
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            disabled={deletingBusy}
                            onClick={() => setDeletingPasskey(null)}
                            className={FLUX_FILLED_BTN_CLASS}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={deletingBusy}
                            onClick={() => {
                                if (!deletingPasskey) {
                                    return;
                                }
                                setDeletingBusy(true);
                                router.delete(`/user/passkeys/${deletingPasskey.id}`, {
                                    preserveScroll: true,
                                    onFinish: () => {
                                        setDeletingBusy(false);
                                        setDeletingPasskey(null);
                                    },
                                });
                            }}
                            className={FLUX_DANGER_BTN_CLASS}
                        >
                            {deletingBusy ? 'Removing...' : 'Remove passkey'}
                        </button>
                    </div>
                </div>
            </FluxModal>

            {/* Two-Factor Setup Modal */}
            <FluxModal
                open={!twoFactor.enabled && Boolean(twoFactor.pendingSecret)}
                onClose={closeSetupModal}
                maxWidthClass="max-w-md"
            >
                <div className="flex flex-col items-center space-y-5 text-center">
                    <div className="flex size-12 items-center justify-center rounded-full border border-[var(--border)] bg-black/[4%] dark:bg-white/10">
                        <QrCodeIcon className="size-6 text-[var(--ink)]" />
                    </div>

                    {setupStep === 'qr' && !totpForm.errors.code ? (
                        <>
                            <div>
                                <h2 className="text-lg font-medium text-[var(--ink)]">
                                    Enable two-factor authentication
                                </h2>
                                <p className="mt-1 text-sm text-[var(--muted)]">
                                    To finish enabling two-factor authentication, scan the QR code or enter the setup
                                    key in your authenticator app.
                                </p>
                            </div>

                            {twoFactor.qrCodeSvg && (
                                <div
                                    className="flex aspect-square w-56 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-white p-3"
                                    dangerouslySetInnerHTML={{ __html: twoFactor.qrCodeSvg }}
                                />
                            )}

                            <button
                                type="button"
                                onClick={() => setSetupStep('verify')}
                                className={`${FLUX_PRIMARY_BTN_CLASS} w-full`}
                            >
                                Continue
                            </button>

                            <div className="relative flex w-full items-center py-1">
                                <div className="flex-grow border-t border-[var(--border)]" />
                                <span className="mx-3 shrink text-xs text-[var(--muted)]">
                                    or, enter the code manually
                                </span>
                                <div className="flex-grow border-t border-[var(--border)]" />
                            </div>

                            <div className="flex w-full items-center overflow-hidden rounded-lg border border-[var(--border)] bg-white dark:bg-white/10">
                                <input
                                    type="text"
                                    readOnly
                                    value={twoFactor.pendingSecret ?? ''}
                                    className="h-10 flex-1 bg-transparent px-3 font-mono text-xs text-[var(--ink)] focus:outline-none"
                                />
                                <button
                                    type="button"
                                    aria-label="Copy setup key"
                                    onClick={copySetupKey}
                                    className="flex h-10 items-center border-s border-[var(--border)] px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    {copiedKey ? (
                                        <CheckIcon className="size-4 text-[var(--accent)]" />
                                    ) : (
                                        <ClipboardIcon className="size-4" />
                                    )}
                                </button>
                            </div>
                        </>
                    ) : (
                        <form onSubmit={submitTotpConfirm} className="w-full space-y-5">
                            <div>
                                <h2 className="text-lg font-medium text-[var(--ink)]">Verify authentication code</h2>
                                <p className="mt-1 text-sm text-[var(--muted)]">
                                    Enter the 6-digit code from your authenticator app.
                                </p>
                            </div>

                            <OtpSixInput
                                value={totpForm.data.code}
                                onChange={(val) => totpForm.setData('code', val)}
                                autoFocus
                            />
                            {totpForm.errors.code && (
                                <p className="text-sm text-[var(--red)]">{totpForm.errors.code}</p>
                            )}

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSetupStep('qr')}
                                    className={FLUX_FILLED_BTN_CLASS}
                                >
                                    Back
                                </button>
                                <button type="submit" disabled={totpForm.processing} className={FLUX_PRIMARY_BTN_CLASS}>
                                    {totpForm.processing ? 'Confirming...' : 'Confirm'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </FluxModal>
        </>
    );
}

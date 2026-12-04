import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { FLUX_INPUT_CLASS, FLUX_PRIMARY_BTN_CLASS, PlusIcon } from './FluxPrimitives';

export function isPasskeySupported(): boolean {
    return (
        typeof window !== 'undefined' &&
        typeof window.PublicKeyCredential !== 'undefined' &&
        typeof navigator !== 'undefined' &&
        typeof navigator.credentials?.create === 'function' &&
        typeof navigator.credentials?.get === 'function'
    );
}

export function readXsrfHeader(): Record<string, string> {
    if (typeof document === 'undefined') {
        return {};
    }
    const match = document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='));
    if (!match) {
        return {};
    }
    const raw = match.slice('XSRF-TOKEN='.length);
    try {
        return { 'X-XSRF-TOKEN': decodeURIComponent(raw) };
    } catch {
        return { 'X-XSRF-TOKEN': raw };
    }
}

function base64UrlToBytes(base64url: string): Uint8Array<ArrayBuffer> {
    const normalized = base64url.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    const binary = window.atob(padded);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function bytesToBase64Url(source: ArrayBuffer): string {
    const bytes = new Uint8Array(source);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i += 1) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function isUserCancelledError(err: unknown): boolean {
    if (!(err instanceof Error)) {
        return false;
    }
    return err.name === 'NotAllowedError' || err.name === 'AbortError';
}

function extractApiError(payload: unknown, fallback: string): string {
    if (payload && typeof payload === 'object') {
        const record = payload as Record<string, unknown>;
        if (record.errors && typeof record.errors === 'object') {
            for (const val of Object.values(record.errors as Record<string, unknown>)) {
                if (Array.isArray(val) && typeof val[0] === 'string') {
                    return val[0];
                }
                if (typeof val === 'string') {
                    return val;
                }
            }
        }
        if (typeof record.message === 'string' && record.message.trim().length > 0) {
            return record.message;
        }
    }
    return fallback;
}

function getDefaultPasskeyName(): string {
    if (typeof navigator === 'undefined') {
        return '';
    }
    const ua = navigator.userAgent;
    const browser = [
        { pattern: /Edg|Edge/, name: 'Edge' },
        { pattern: /OPR|Opera|OPiOS/, name: 'Opera' },
        { pattern: /Firefox|FxiOS/, name: 'Firefox' },
        { pattern: /Chrome|CriOS/, name: 'Chrome' },
        { pattern: /Safari/, name: 'Safari' },
    ].find(({ pattern }) => pattern.test(ua))?.name;

    const os = [
        { pattern: /iPhone/, name: 'iPhone' },
        { pattern: /iPad|Macintosh(?=.*Mobile)/, name: 'iPad' },
        { pattern: /Android/, name: 'Android' },
        { pattern: /Mac/, name: 'Mac' },
        { pattern: /Windows/, name: 'Windows' },
        { pattern: /Linux/, name: 'Linux' },
    ].find(({ pattern }) => pattern.test(ua))?.name;

    return [browser, os].filter(Boolean).join(' on ');
}

interface RawCredentialDescriptor {
    id: string;
    type: PublicKeyCredentialType;
    transports?: AuthenticatorTransport[];
}

interface RawRequestOptions {
    challenge: string;
    timeout?: number;
    rpId?: string;
    userVerification?: UserVerificationRequirement;
    allowCredentials?: RawCredentialDescriptor[];
    extensions?: AuthenticationExtensionsClientInputs;
}

interface RawCreationOptions {
    challenge: string;
    rp: PublicKeyCredentialRpEntity;
    user: {
        id: string;
        name: string;
        displayName: string;
    };
    pubKeyCredParams: PublicKeyCredentialParameters[];
    timeout?: number;
    attestation?: AttestationConveyancePreference;
    authenticatorSelection?: AuthenticatorSelectionCriteria;
    excludeCredentials?: RawCredentialDescriptor[];
    extensions?: AuthenticationExtensionsClientInputs;
}

export function FingerPrintIcon({ className = 'size-4' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7.864 4.243A7.5 7.5 0 0 1 19.5 10.5c0 2.92-.556 5.709-1.568 8.268M5.742 6.364A7.465 7.465 0 0 0 4.5 10.5a7.464 7.464 0 0 1-1.15 3.993m1.989 3.559A11.209 11.209 0 0 0 8.25 10.5a3.75 3.75 0 1 1 7.5 0c0 .527-.021 1.049-.064 1.565M12 10.5a14.94 14.94 0 0 1-3.6 9.75m6.633-4.596a18.666 18.666 0 0 1-2.485 5.33"
            />
        </svg>
    );
}

export function KeyIcon({ className = 'size-5' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z"
            />
        </svg>
    );
}

export function TrashIcon({ className = 'size-4' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
            />
        </svg>
    );
}

interface PasskeyVerifyProps {
    optionsUrl?: string;
    submitUrl?: string;
    label?: string;
    loadingLabel?: string;
    separator?: string;
    remember?: boolean;
    invitation?: string;
}

export function PasskeyVerify({
    optionsUrl = '/passkeys/login/options',
    submitUrl = '/passkeys/login',
    label = 'Sign in with a passkey',
    loadingLabel = 'Authenticating...',
    separator = 'Or continue with email',
    remember = false,
    invitation = '',
}: PasskeyVerifyProps) {
    const [supported, setSupported] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setSupported(isPasskeySupported());
    }, []);

    if (!supported) {
        return null;
    }

    const handleVerify = async () => {
        setLoading(true);
        setError(null);

        try {
            const optionsRes = await fetch(optionsUrl, {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    ...readXsrfHeader(),
                },
            });
            const optionsBody = (await optionsRes.json().catch(() => null)) as {
                options?: RawRequestOptions;
            } | null;

            if (!optionsRes.ok || !optionsBody?.options) {
                throw new Error(extractApiError(optionsBody, 'Unable to initialize passkey verification.'));
            }

            const raw = optionsBody.options;
            const publicKey: PublicKeyCredentialRequestOptions = {
                challenge: base64UrlToBytes(raw.challenge),
                timeout: raw.timeout,
                rpId: raw.rpId,
                userVerification: raw.userVerification,
                extensions: raw.extensions,
                allowCredentials: raw.allowCredentials?.map((item) => ({
                    id: base64UrlToBytes(item.id),
                    type: item.type,
                    transports: item.transports,
                })),
            };

            const assertion = (await navigator.credentials.get({
                publicKey,
            })) as PublicKeyCredential | null;

            if (!assertion) {
                return;
            }

            const response = assertion.response as AuthenticatorAssertionResponse;
            const credentialPayload = {
                id: assertion.id,
                rawId: bytesToBase64Url(assertion.rawId),
                type: assertion.type,
                response: {
                    authenticatorData: bytesToBase64Url(response.authenticatorData),
                    clientDataJSON: bytesToBase64Url(response.clientDataJSON),
                    signature: bytesToBase64Url(response.signature),
                    userHandle: response.userHandle ? bytesToBase64Url(response.userHandle) : null,
                },
                clientExtensionResults: assertion.getClientExtensionResults?.() ?? {},
            };

            const submitRes = await fetch(submitUrl, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    ...readXsrfHeader(),
                },
                body: JSON.stringify({
                    credential: credentialPayload,
                    remember,
                    invitation: invitation || undefined,
                }),
            });

            const submitBody = (await submitRes.json().catch(() => null)) as { redirect?: string } | null;
            if (!submitRes.ok) {
                throw new Error(extractApiError(submitBody, 'Unable to verify passkey. Please try again.'));
            }

            router.visit(submitBody?.redirect || '/dashboard');
        } catch (err) {
            if (!isUserCancelledError(err)) {
                setError(err instanceof Error ? err.message : 'Unable to verify passkey.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <div className="grid gap-2">
                <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleVerify()}
                    className="focus-ring-signature inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-white px-4 text-sm font-medium text-[var(--ink)] shadow-xs transition-colors hover:bg-black/[3%] disabled:opacity-50 dark:bg-white/[6%] dark:hover:bg-white/10"
                >
                    <FingerPrintIcon className="size-4 text-[var(--muted)]" />
                    <span>{loading ? loadingLabel : label}</span>
                </button>

                {error && <p className="text-center text-sm text-[var(--red)]">{error}</p>}
            </div>

            <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[var(--border)]" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-[var(--bg)] px-2 text-[var(--muted)]">{separator}</span>
                </div>
            </div>
        </div>
    );
}

export function PasskeyRegistration() {
    const [supported, setSupported] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        setSupported(isPasskeySupported());
        setName(getDefaultPasskeyName());
    }, []);

    useEffect(() => {
        if (showForm) {
            inputRef.current?.focus();
        }
    }, [showForm]);

    if (!supported) {
        return <p className="text-sm text-[var(--muted)]">Passkeys are not supported in this browser.</p>;
    }

    const handleRegister = async () => {
        const trimmed = name.trim();
        if (!trimmed || loading) {
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const optionsRes = await fetch('/user/passkeys/options', {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    ...readXsrfHeader(),
                },
            });

            if (optionsRes.status === 423) {
                router.visit('/user/confirm-password');
                return;
            }

            const optionsBody = (await optionsRes.json().catch(() => null)) as {
                options?: RawCreationOptions;
            } | null;

            if (!optionsRes.ok || !optionsBody?.options) {
                throw new Error(extractApiError(optionsBody, 'Unable to initialize passkey registration.'));
            }

            const raw = optionsBody.options;
            const publicKey: PublicKeyCredentialCreationOptions = {
                challenge: base64UrlToBytes(raw.challenge),
                rp: raw.rp,
                user: {
                    id: base64UrlToBytes(raw.user.id),
                    name: raw.user.name,
                    displayName: raw.user.displayName,
                },
                pubKeyCredParams: raw.pubKeyCredParams,
                timeout: raw.timeout,
                attestation: raw.attestation,
                authenticatorSelection: raw.authenticatorSelection,
                extensions: raw.extensions,
                excludeCredentials: raw.excludeCredentials?.map((item) => ({
                    id: base64UrlToBytes(item.id),
                    type: item.type,
                    transports: item.transports,
                })),
            };

            const created = (await navigator.credentials.create({
                publicKey,
            })) as PublicKeyCredential | null;

            if (!created) {
                return;
            }

            const response = created.response as AuthenticatorAttestationResponse & {
                getTransports?: () => string[];
            };
            const credentialPayload = {
                id: created.id,
                rawId: bytesToBase64Url(created.rawId),
                type: created.type,
                response: {
                    attestationObject: bytesToBase64Url(response.attestationObject),
                    clientDataJSON: bytesToBase64Url(response.clientDataJSON),
                    transports: typeof response.getTransports === 'function' ? response.getTransports() : undefined,
                },
                clientExtensionResults: created.getClientExtensionResults?.() ?? {},
            };

            const storeRes = await fetch('/user/passkeys', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    ...readXsrfHeader(),
                },
                body: JSON.stringify({
                    name: trimmed,
                    credential: credentialPayload,
                }),
            });

            if (storeRes.status === 423) {
                router.visit('/user/confirm-password');
                return;
            }

            const storeBody = (await storeRes.json().catch(() => null)) as unknown;
            if (!storeRes.ok) {
                throw new Error(extractApiError(storeBody, 'Unable to register passkey. Please try again.'));
            }

            setShowForm(false);
            setName(getDefaultPasskeyName());
            router.reload({ only: ['passkeys'] });
        } catch (err) {
            if (!isUserCancelledError(err)) {
                setError(err instanceof Error ? err.message : 'Unable to register passkey.');
            }
        } finally {
            setLoading(false);
        }
    };

    if (!showForm) {
        return (
            <div>
                <button
                    type="button"
                    onClick={() => {
                        setName((prev) => prev || getDefaultPasskeyName());
                        setShowForm(true);
                    }}
                    className={FLUX_PRIMARY_BTN_CLASS}
                >
                    <PlusIcon className="size-4" />
                    <span>Add passkey</span>
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-4 rounded-lg border border-[var(--border)] bg-black/[2%] p-4 dark:bg-white/[4%]">
            <div className="grid gap-2">
                <label htmlFor="passkey_name" className="text-sm font-medium text-[var(--ink)]">
                    Passkey name
                </label>
                <input
                    id="passkey_name"
                    ref={inputRef}
                    type="text"
                    value={name}
                    placeholder="e.g., MacBook Pro, iPhone"
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleRegister();
                        }
                    }}
                    className={FLUX_INPUT_CLASS}
                />
                <p className="text-xs text-[var(--muted)]">Give this passkey a name to help you identify it later.</p>
            </div>

            {error && <p className="text-sm text-[var(--red)]">{error}</p>}

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    disabled={loading || !name.trim()}
                    onClick={() => void handleRegister()}
                    className={FLUX_PRIMARY_BTN_CLASS}
                >
                    {loading ? 'Registering...' : 'Register passkey'}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        setShowForm(false);
                        setError(null);
                    }}
                    className="focus-ring-signature inline-flex h-10 cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-medium text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
}

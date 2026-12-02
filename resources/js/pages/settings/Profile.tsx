import { Head, router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import SettingsLayout from '../../layouts/SettingsLayout';
import { type SharedAuthAccount } from '../../layouts/UserAppLayout';

interface ProfileProps {
    profile: SharedAuthAccount;
    mustVerifyEmail: boolean;
    canDeleteAccount: boolean;
}

export default function Profile({ profile, mustVerifyEmail, canDeleteAccount }: ProfileProps) {
    const { props } = usePage<{ status?: string | null }>();
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);

    const form = useForm({
        username: profile.username ?? '',
        firstname: profile.firstname ?? '',
        lastname: profile.lastname ?? '',
        email: profile.email,
    });

    const deleteForm = useForm({
        current_password: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/settings/profile');
    };

    const submitDelete = (e: FormEvent) => {
        e.preventDefault();
        deleteForm.post('/settings/profile/delete');
    };

    return (
        <>
            <Head title="Profile settings" />

            <SettingsLayout heading="Profile" subheading="Update your username, name, and email address.">
                <form
                    onSubmit={submit}
                    className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="username" className="font-mono text-xs uppercase text-[var(--muted)]">
                            Username
                        </label>
                        <input
                            id="username"
                            type="text"
                            required
                            value={form.data.username}
                            onChange={(e) => form.setData('username', e.target.value)}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                        />
                        {form.errors.username && (
                            <span className="font-mono text-xs text-[var(--red)]">{form.errors.username}</span>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="firstname" className="font-mono text-xs uppercase text-[var(--muted)]">
                                First name
                            </label>
                            <input
                                id="firstname"
                                type="text"
                                required
                                value={form.data.firstname}
                                onChange={(e) => form.setData('firstname', e.target.value)}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                            />
                            {form.errors.firstname && (
                                <span className="font-mono text-xs text-[var(--red)]">{form.errors.firstname}</span>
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
                                value={form.data.lastname}
                                onChange={(e) => form.setData('lastname', e.target.value)}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                            />
                            {form.errors.lastname && (
                                <span className="font-mono text-xs text-[var(--red)]">{form.errors.lastname}</span>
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
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                        />
                        {form.errors.email && (
                            <span className="font-mono text-xs text-[var(--red)]">{form.errors.email}</span>
                        )}
                    </div>

                    {mustVerifyEmail && !profile.email_verified && (
                        <div className="rounded-md border border-[var(--primary)] bg-[color-mix(in_oklch,var(--primary)_12%,transparent)] p-3 font-mono text-xs text-[var(--ink)]">
                            <p>Your email address is unverified.</p>
                            <button
                                type="button"
                                onClick={() => router.post('/email/verification-notification')}
                                className="mt-1 font-semibold text-[var(--primary)] underline"
                            >
                                Click here to re-send the verification email.
                            </button>
                            {props.status === 'verification-link-sent' && (
                                <p className="mt-1 text-[var(--accent)]">
                                    A new verification link has been sent to your email address.
                                </p>
                            )}
                        </div>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] disabled:opacity-50"
                        >
                            {form.processing ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>

                {canDeleteAccount && (
                    <div className="flex flex-col gap-3 rounded-lg border border-[var(--red)]/50 bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h3 className="text-sm font-semibold text-[var(--ink)]">Delete account</h3>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Delete your account and sign out of all active sessions.
                            </p>
                        </div>
                        <div>
                            <button
                                type="button"
                                onClick={() => setDeleteModalOpen(true)}
                                className="rounded-md border border-[var(--red)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--red)] hover:bg-[color-mix(in_oklch,var(--red)_14%,transparent)]"
                            >
                                Delete account
                            </button>
                        </div>
                    </div>
                )}
            </SettingsLayout>

            {deleteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-base font-semibold text-[var(--ink)]">
                                Are you sure you want to delete your account?
                            </h2>
                            <p className="font-mono text-xs text-[var(--muted)]">
                                Please enter your password to confirm you would like to permanently deactivate your
                                account.
                            </p>
                        </div>
                        <form onSubmit={submitDelete} className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="delete-current-password"
                                    className="font-mono text-xs uppercase text-[var(--muted)]"
                                >
                                    Current password
                                </label>
                                <input
                                    id="delete-current-password"
                                    type="password"
                                    required
                                    autoFocus
                                    value={deleteForm.data.current_password}
                                    onChange={(e) => deleteForm.setData('current_password', e.target.value)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--red)] focus:outline-none"
                                />
                                {deleteForm.errors.current_password && (
                                    <span className="font-mono text-xs text-[var(--red)]">
                                        {deleteForm.errors.current_password}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setDeleteModalOpen(false)}
                                    className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={deleteForm.processing}
                                    className="rounded-md bg-[var(--red)] px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50"
                                >
                                    {deleteForm.processing ? 'Deleting...' : 'Delete account'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}

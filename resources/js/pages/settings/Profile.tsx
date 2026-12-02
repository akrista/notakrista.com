import { Head, router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import {
    FLUX_DANGER_BTN_CLASS,
    FLUX_FILLED_BTN_CLASS,
    FLUX_INPUT_CLASS,
    FLUX_PRIMARY_BTN_CLASS,
    FluxModal,
    PasswordInput,
} from '../../components/FluxPrimitives';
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

            <SettingsLayout heading="Profile" subheading="Update your profile details and email address">
                <form onSubmit={submit} className="my-6 w-full space-y-6">
                    <div className="grid gap-2">
                        <label htmlFor="username" className="text-sm font-medium text-[var(--ink)]">
                            Username
                        </label>
                        <input
                            id="username"
                            type="text"
                            required
                            autoComplete="username"
                            value={form.data.username}
                            onChange={(e) => form.setData('username', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {form.errors.username && <p className="text-sm text-[var(--red)]">{form.errors.username}</p>}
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
                                value={form.data.firstname}
                                onChange={(e) => form.setData('firstname', e.target.value)}
                                className={FLUX_INPUT_CLASS}
                            />
                            {form.errors.firstname && (
                                <p className="text-sm text-[var(--red)]">{form.errors.firstname}</p>
                            )}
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
                                value={form.data.lastname}
                                onChange={(e) => form.setData('lastname', e.target.value)}
                                className={FLUX_INPUT_CLASS}
                            />
                            {form.errors.lastname && (
                                <p className="text-sm text-[var(--red)]">{form.errors.lastname}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="email" className="text-sm font-medium text-[var(--ink)]">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            autoComplete="email"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {form.errors.email && <p className="text-sm text-[var(--red)]">{form.errors.email}</p>}

                        {mustVerifyEmail && !profile.email_verified && (
                            <div className="mt-2 text-sm text-[var(--muted)]">
                                <p>
                                    Your email address is unverified.{' '}
                                    <button
                                        type="button"
                                        onClick={() => router.post('/email/verification-notification')}
                                        className="cursor-pointer font-medium text-[var(--ink)] underline underline-offset-4"
                                    >
                                        Click here to re-send the verification email.
                                    </button>
                                </p>
                                {props.status === 'verification-link-sent' && (
                                    <p className="mt-2 font-medium text-[var(--accent)]">
                                        A new verification link has been sent to your email address.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        <button type="submit" disabled={form.processing} className={FLUX_PRIMARY_BTN_CLASS}>
                            {form.processing ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>

                {canDeleteAccount && (
                    <section className="mt-10 space-y-6">
                        <div className="relative mb-5">
                            <h3 className="text-lg font-medium text-[var(--ink)]">Delete account</h3>
                            <p className="mt-1 text-sm text-[var(--muted)]">
                                Delete your account and all of its resources
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setDeleteModalOpen(true)}
                            className={FLUX_DANGER_BTN_CLASS}
                        >
                            Delete account
                        </button>
                    </section>
                )}
            </SettingsLayout>

            <FluxModal open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} maxWidthClass="max-w-lg">
                <form onSubmit={submitDelete} className="space-y-6">
                    <div>
                        <h2 className="text-lg font-medium text-[var(--ink)]">
                            Are you sure you want to delete your account?
                        </h2>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                            Once your account is deleted, all of its resources and data will be permanently deleted.
                            Please enter your password to confirm you would like to permanently delete your account.
                        </p>
                    </div>

                    <div className="grid gap-2">
                        <label htmlFor="delete-current-password" className="text-sm font-medium text-[var(--ink)]">
                            Password
                        </label>
                        <PasswordInput
                            id="delete-current-password"
                            required
                            autoFocus
                            placeholder="Password"
                            value={deleteForm.data.current_password}
                            onChange={(e) => deleteForm.setData('current_password', e.target.value)}
                            error={deleteForm.errors.current_password}
                        />
                    </div>

                    <div className="flex justify-end space-x-2">
                        <button
                            type="button"
                            onClick={() => setDeleteModalOpen(false)}
                            className={FLUX_FILLED_BTN_CLASS}
                        >
                            Cancel
                        </button>
                        <button type="submit" disabled={deleteForm.processing} className={FLUX_DANGER_BTN_CLASS}>
                            {deleteForm.processing ? 'Deleting...' : 'Delete account'}
                        </button>
                    </div>
                </form>
            </FluxModal>
        </>
    );
}

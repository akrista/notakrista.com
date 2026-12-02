import { Link, router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent } from 'react';

import AuthCardLayout from '../../layouts/AuthCardLayout';

export default function VerifyEmail() {
    const { props } = usePage<{ status?: string | null }>();
    const { post, processing } = useForm({});

    const resend = (e: FormEvent) => {
        e.preventDefault();
        post('/email/verification-notification');
    };

    return (
        <AuthCardLayout
            title="Verify email"
            heading="Verify your email address"
            description="Please verify your email address by clicking on the link we just emailed to you."
            footer={
                <div className="flex items-center justify-center gap-4">
                    <Link href="/settings/profile" className="text-[var(--primary)] hover:underline">
                        Edit profile
                    </Link>
                    <span>·</span>
                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="text-[var(--red)] hover:underline"
                    >
                        Log out
                    </button>
                </div>
            }
        >
            {props.status === 'verification-link-sent' && (
                <div
                    role="status"
                    className="rounded border border-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_14%,transparent)] px-3 py-2 font-mono text-xs text-[var(--accent)]"
                >
                    A new verification link has been sent to the email address you provided during registration.
                </div>
            )}

            <form onSubmit={resend} className="flex flex-col gap-3">
                <button
                    type="submit"
                    disabled={processing}
                    className="focus-ring-signature rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                    {processing ? 'Sending...' : 'Resend verification email'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

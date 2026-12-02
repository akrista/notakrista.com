import { router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent } from 'react';

import { FLUX_PRIMARY_BTN_CLASS } from '../../components/FluxPrimitives';
import AuthCardLayout from '../../layouts/AuthCardLayout';

export default function VerifyEmail() {
    const { props } = usePage<{ status?: string | null }>();
    const { post, processing } = useForm({});

    const resend = (e: FormEvent) => {
        e.preventDefault();
        post('/email/verification-notification');
    };

    return (
        <AuthCardLayout title="Email verification">
            <div className="flex flex-col gap-6">
                <p className="text-center text-sm text-[var(--ink)]">
                    Please verify your email address by clicking on the link we just emailed to you.
                </p>

                {props.status === 'verification-link-sent' && (
                    <p role="status" className="text-center text-sm font-medium text-[var(--accent)]">
                        A new verification link has been sent to the email address you provided during registration.
                    </p>
                )}

                <div className="flex flex-col items-center justify-between space-y-3">
                    <form onSubmit={resend} className="w-full">
                        <button type="submit" disabled={processing} className={`${FLUX_PRIMARY_BTN_CLASS} w-full`}>
                            {processing ? 'Sending...' : 'Resend verification email'}
                        </button>
                    </form>

                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="cursor-pointer text-sm text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                        Log out
                    </button>
                </div>
            </div>
        </AuthCardLayout>
    );
}

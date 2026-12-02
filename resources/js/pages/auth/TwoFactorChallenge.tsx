import { useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import { FLUX_INPUT_CLASS, FLUX_PRIMARY_BTN_CLASS, OtpSixInput } from '../../components/FluxPrimitives';
import AuthCardLayout from '../../layouts/AuthCardLayout';

export default function TwoFactorChallenge() {
    const [recoveryMode, setRecoveryMode] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        code: '',
        recovery_code: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/two-factor-challenge');
    };

    return (
        <AuthCardLayout
            title="Two-factor authentication"
            heading={recoveryMode ? 'Recovery code' : 'Authentication code'}
            description={
                recoveryMode
                    ? 'Please confirm access to your account by entering one of your emergency recovery codes.'
                    : 'Enter the authentication code provided by your authenticator application.'
            }
            footer={
                <div className="text-sm leading-tight">
                    <span className="opacity-60">or you can </span>
                    <button
                        type="button"
                        onClick={() => {
                            setRecoveryMode((prev) => !prev);
                            setData('code', '');
                            setData('recovery_code', '');
                        }}
                        className="cursor-pointer font-medium text-[var(--ink)] underline underline-offset-4"
                    >
                        {recoveryMode ? 'login using an authentication code' : 'login using a recovery code'}
                    </button>
                </div>
            }
        >
            <form onSubmit={submit} className="space-y-5 text-center">
                {!recoveryMode ? (
                    <div className="flex flex-col items-center justify-center space-y-3">
                        <OtpSixInput value={data.code} onChange={(val) => setData('code', val)} autoFocus />
                        {errors.code && <p className="text-sm text-[var(--red)]">{errors.code}</p>}
                    </div>
                ) : (
                    <div className="space-y-2 text-left">
                        <input
                            type="text"
                            name="recovery_code"
                            required
                            autoFocus
                            autoComplete="one-time-code"
                            value={data.recovery_code}
                            onChange={(e) => setData('recovery_code', e.target.value)}
                            className={FLUX_INPUT_CLASS}
                        />
                        {(errors.recovery_code || errors.code) && (
                            <p className="text-sm text-[var(--red)]">{errors.recovery_code ?? errors.code}</p>
                        )}
                    </div>
                )}

                <button type="submit" disabled={processing} className={`${FLUX_PRIMARY_BTN_CLASS} w-full`}>
                    {processing ? 'Continuing...' : 'Continue'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

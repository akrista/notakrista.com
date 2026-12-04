import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import { FLUX_PRIMARY_BTN_CLASS, PasswordInput } from '../../components/FluxPrimitives';
import { PasskeyVerify } from '../../components/PasskeyControls';
import AuthCardLayout from '../../layouts/AuthCardLayout';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors } = useForm({
        password: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/user/confirm-password');
    };

    return (
        <AuthCardLayout
            title="Confirm password"
            heading="Confirm password"
            description="This is a secure area of the application. Please confirm your password before continuing."
        >
            <PasskeyVerify
                optionsUrl="/passkeys/confirm/options"
                submitUrl="/passkeys/confirm"
                label="Confirm with passkey"
                loadingLabel="Confirming..."
                separator="Or confirm with password"
            />

            <form onSubmit={submit} className="flex flex-col gap-6">
                <div className="grid gap-2">
                    <label htmlFor="password" className="text-sm font-medium text-[var(--ink)]">
                        Password
                    </label>
                    <PasswordInput
                        id="password"
                        required
                        autoFocus
                        autoComplete="current-password"
                        placeholder="Password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        error={errors.password}
                    />
                </div>

                <button type="submit" disabled={processing} className={`${FLUX_PRIMARY_BTN_CLASS} w-full`}>
                    {processing ? 'Confirming...' : 'Confirm'}
                </button>
            </form>
        </AuthCardLayout>
    );
}

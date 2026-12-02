import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { type FormEvent } from 'react';

export default function Login() {
    const { props } = usePage<{ status?: string | null }>();
    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
        remember: true,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/login');
    };

    return (
        <>
            <Head title="Sign in · nk. studio" />

            <div className="transition-theme flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-[var(--ink)]">
                <div className="flex w-full max-w-sm flex-col gap-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8">
                    <div className="flex flex-col gap-1 border-b border-[var(--border)] pb-4">
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold tracking-tight text-[var(--primary)]">
                                nk.
                            </span>
                            <span className="font-mono text-base font-medium tracking-wider text-[var(--muted)]">
                                studio
                            </span>
                        </div>
                        <p className="font-mono text-xs text-[var(--muted)]">
                            Sign in to The Working Bench backoffice.
                        </p>
                    </div>

                    {props.status && (
                        <div className="rounded border border-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_14%,transparent)] px-3 py-2 font-mono text-xs text-[var(--accent)]">
                            {props.status}
                        </div>
                    )}

                    <form onSubmit={submit} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="login"
                                className="font-mono text-xs uppercase text-[var(--muted)]"
                            >
                                Email or Username
                            </label>
                            <input
                                id="login"
                                type="text"
                                required
                                autoFocus
                                autoComplete="username"
                                value={data.login}
                                onChange={(e) => setData('login', e.target.value)}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                            />
                            {errors.login && (
                                <span className="font-mono text-xs text-[var(--red)]">
                                    {errors.login}
                                </span>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="password"
                                className="font-mono text-xs uppercase text-[var(--muted)]"
                            >
                                Password
                            </label>
                            <input
                                id="password"
                                type="password"
                                required
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                            />
                            {errors.password && (
                                <span className="font-mono text-xs text-[var(--red)]">
                                    {errors.password}
                                </span>
                            )}
                        </div>

                        <label className="flex items-center gap-2 font-mono text-xs text-[var(--muted)]">
                            <input
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="accent-[var(--primary)]"
                            />
                            <span>Remember this device</span>
                        </label>

                        <button
                            type="submit"
                            disabled={processing}
                            className="focus-ring-signature mt-1 rounded-md bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--primary-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                            {processing ? 'Signing in...' : 'Sign in'}
                        </button>
                    </form>

                    <div className="border-t border-[var(--border)] pt-3 text-center">
                        <Link
                            href="/"
                            className="font-mono text-xs text-[var(--muted)] hover:text-[var(--primary)]"
                        >
                            ← Back to public bench
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}

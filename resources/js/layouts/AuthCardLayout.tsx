import { Head, Link, usePage } from '@inertiajs/react';
import { type ReactNode, useEffect } from 'react';

import { type ThemeMode } from './GuestLayout';

interface AuthCardLayoutProps {
    title: string;
    heading: string;
    description: string;
    children: ReactNode;
    footer?: ReactNode;
}

export default function AuthCardLayout({ title, heading, description, children, footer }: AuthCardLayoutProps) {
    const { props } = usePage<{ status?: string | null; errorBanner?: string | null }>();

    useEffect(() => {
        if (typeof window === 'undefined' || typeof document === 'undefined') {
            return;
        }
        const saved = (window.localStorage.getItem('theme') as ThemeMode | null) ?? 'system';
        const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
        const useLight = saved === 'light' || (saved === 'system' && prefersLight);
        document.documentElement.classList.toggle('light', useLight);
    }, []);

    return (
        <>
            <Head title={title} />

            <div className="transition-theme flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-[var(--ink)]">
                <div className="flex w-full max-w-md flex-col gap-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8">
                    <div className="flex flex-col gap-2 border-b border-[var(--border)] pb-4">
                        <Link href="/" className="focus-ring-signature inline-flex w-fit items-baseline gap-2">
                            <span className="text-3xl font-bold tracking-tight text-[var(--primary)]">nk.</span>
                            <span className="font-mono text-xs uppercase tracking-widest text-[var(--muted)]">
                                account
                            </span>
                        </Link>
                        <h1 className="text-lg font-semibold text-[var(--ink)]">{heading}</h1>
                        <p className="font-mono text-xs text-[var(--muted)]">{description}</p>
                    </div>

                    {props.status && props.status !== 'verification-link-sent' && (
                        <div
                            role="status"
                            className="rounded border border-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_14%,transparent)] px-3 py-2 font-mono text-xs text-[var(--accent)]"
                        >
                            {props.status}
                        </div>
                    )}

                    {props.errorBanner && (
                        <div
                            role="alert"
                            className="rounded border border-[var(--red)] bg-[color-mix(in_oklch,var(--red)_14%,transparent)] px-3 py-2 font-mono text-xs text-[var(--red)]"
                        >
                            {props.errorBanner}
                        </div>
                    )}

                    {children}

                    {footer && (
                        <div className="border-t border-[var(--border)] pt-4 text-center font-mono text-xs text-[var(--muted)]">
                            {footer}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

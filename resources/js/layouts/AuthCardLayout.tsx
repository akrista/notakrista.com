import { Head, Link, usePage } from '@inertiajs/react';
import { type ReactNode, useEffect } from 'react';

import { applyThemePreference, readStoredTheme } from '../components/FluxPrimitives';

interface AuthCardLayoutProps {
    title: string;
    heading?: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
}

export default function AuthCardLayout({ title, heading, description, children, footer }: AuthCardLayoutProps) {
    const { props } = usePage<{ status?: string | null; errorBanner?: string | null }>();

    useEffect(() => {
        applyThemePreference(readStoredTheme());
    }, []);

    return (
        <>
            <Head title={title} />

            <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-[var(--bg)] p-6 font-sans text-[var(--ink)] antialiased md:p-10">
                <div className="flex w-full max-w-sm flex-col gap-2">
                    <Link
                        href="/"
                        className="focus-ring-signature mx-auto flex flex-col items-center gap-2 font-medium"
                    >
                        <span className="mb-1 flex size-9 items-center justify-center rounded-md">
                            <img src="/logo.png" alt="notakrista.com" className="size-9 object-contain" />
                        </span>
                        <span className="sr-only">notakrista.com</span>
                    </Link>

                    <div className="mt-4 flex flex-col gap-6">
                        {heading && (
                            <div className="flex w-full flex-col text-center">
                                <h1 className="text-2xl font-medium tracking-tight text-[var(--ink)]">{heading}</h1>
                                {description && <p className="mt-1.5 text-sm text-[var(--muted)]">{description}</p>}
                            </div>
                        )}

                        {props.status && props.status !== 'verification-link-sent' && (
                            <div role="status" className="text-center text-sm font-medium text-[var(--accent)]">
                                {props.status}
                            </div>
                        )}

                        {props.errorBanner && (
                            <div role="alert" className="text-center text-sm font-medium text-[var(--red)]">
                                {props.errorBanner}
                            </div>
                        )}

                        {children}

                        {footer && <div className="text-center text-sm text-[var(--muted)]">{footer}</div>}
                    </div>
                </div>
            </div>
        </>
    );
}

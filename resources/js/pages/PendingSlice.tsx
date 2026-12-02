import { Head, Link } from '@inertiajs/react';

import { useBenchPreferences } from '../layouts/GuestLayout';

interface Props {
    titleEn: string;
    titleEs: string;
    sliceName: string;
    prodPath: string;
    summaryEn: string;
    summaryEs: string;
}

export default function PendingSlice({ titleEn, titleEs, sliceName, prodPath, summaryEn, summaryEs }: Props) {
    const { language } = useBenchPreferences();

    return (
        <>
            <Head title={`${language === 'es' ? titleEs : titleEn} | Jorge Thomas`} />

            <div className="w-full flex flex-col gap-8">
                <div className="w-full border-b border-[var(--border)] pb-4 flex flex-col gap-2">
                    <h1 className="text-headline text-[var(--ink)]">{language === 'es' ? titleEs : titleEn}</h1>
                    <p className="text-mono text-xs text-[var(--muted)]">{sliceName}</p>
                </div>

                <div className="card-bench flex flex-col gap-5 max-w-2xl">
                    <div className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full bg-[var(--yellow)] inline-block" />
                        <span className="text-mono text-xs uppercase text-[var(--yellow)] font-semibold">
                            {language === 'es'
                                ? 'Programado para la siguiente fase de Rust'
                                : 'Scheduled for Upcoming Rust Slice'}
                        </span>
                    </div>

                    <p className="text-body text-sm text-[var(--muted)]">
                        {language === 'es' ? summaryEs : summaryEn}
                    </p>

                    <div className="flex flex-wrap gap-3 pt-2">
                        <a
                            href={`https://www.notakrista.com${prodPath}`}
                            target="_blank"
                            rel="noreferrer"
                            className="button-cta bg-[var(--primary)] text-[var(--primary-ink)] focus-ring-signature hover:opacity-90"
                        >
                            {language === 'es' ? 'Abrir versión actual en vivo ↗' : 'Open Live Production Page ↗'}
                        </a>
                        <Link
                            href="/"
                            className="button-cta border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-raised)] focus-ring-signature"
                        >
                            {language === 'es' ? 'Volver al inicio' : 'Back to Home'}
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}

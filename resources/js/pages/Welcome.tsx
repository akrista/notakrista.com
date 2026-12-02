import { Head } from '@inertiajs/react';
import { useState } from 'react';

interface Props {
    laravelVersion: string;
    environment: string;
}

interface MigrationSlice {
    change: string;
    scope: string;
    state: 'active' | 'queued';
}

const slices: MigrationSlice[] = [
    {
        change: 'port-to-laravel-rust',
        scope: 'Git worktree (`rust`), Gruvbox tokens, Docker container, Pangolin upstream',
        state: 'active',
    },
    {
        change: 'rust-public-core-pages',
        scope: 'Home, Character, Skills, Stats, Foundry, Donations, Todoticket calculator, i18n',
        state: 'queued',
    },
    {
        change: 'rust-public-inventory-and-syncs',
        scope: 'MTG, Yu-Gi-Oh!, Independencia, Warframe / AlecaFrame parser & catalog jobs',
        state: 'queued',
    },
    {
        change: 'rust-auth-teams-rbac',
        scope: 'Session auth, TOTP 2FA, WebAuthn passkeys, Teams, Role & Permission policies',
        state: 'queued',
    },
    {
        change: 'rust-admin-and-budget',
        scope: 'Purpose-built back-office CRUD views & personal Budget ledger + scheduler',
        state: 'queued',
    },
];

export default function Welcome({ laravelVersion, environment }: Props) {
    const [language, setLanguage] = useState<'en' | 'es'>('en');

    return (
        <>
            <Head title="Jorge Thomas | Working Bench (Rust)" />

            <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
                <header className="h-16 border-b border-[var(--border)] bg-[var(--bg)] px-6 lg:px-12 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <img src="/favicon.png" alt="" className="size-7 rounded-sm" />
                        <span className="font-mono text-sm font-medium text-[var(--ink)]">new.notakrista.com</span>
                        <span className="badge-chip bg-[var(--surface-raised)] text-[var(--ink)] border border-[var(--border)]">
                            laravel-rust v{laravelVersion}
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
                            className="focus-ring-signature font-mono text-xs uppercase px-3 py-1.5 rounded-md border border-[var(--border)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]"
                        >
                            {language === 'en' ? 'ES' : 'EN'}
                        </button>
                        <a
                            href="mailto:info@notakrista.com"
                            className="button-cta focus-ring-signature bg-[var(--primary)] text-[var(--primary-ink)] hover:opacity-90"
                        >
                            {language === 'es' ? 'Enviar correo' : 'Get in touch'}
                        </a>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-6xl grow px-6 py-12 lg:px-12 lg:py-16">
                    <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
                        <section className="w-full lg:w-5/12 flex flex-col gap-6">
                            <div className="flex flex-col gap-3">
                                <h1 className="text-display text-[var(--ink)]">Jorge Thomas</h1>
                                <p className="text-mono text-[var(--muted)]">
                                    {language === 'es'
                                        ? 'ingeniero de software — migrando el banco de trabajo a Rust'
                                        : 'a software engineer — porting the working bench to Rust'}
                                </p>
                            </div>

                            <div>
                                <span className="badge-chip bg-[var(--surface-raised)] text-[var(--ink)] border border-[var(--border)]">
                                    <span className="size-2 rounded-full bg-[var(--accent)] inline-block" />
                                    <span>
                                        {language === 'es'
                                            ? `ejecutando en ${environment} · binario único`
                                            : `running in ${environment} · single binary`}
                                    </span>
                                </span>
                            </div>

                            <p className="text-body text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Esta instancia corre en paralelo junto a www.notakrista.com detrás de Pangolin para comparar cada ruta, modelo y tarea programada mientras migramos de PHP / FrankenPHP a Laravel for Rust.'
                                    : 'This instance runs side-by-side with www.notakrista.com behind Pangolin so every route, model, and scheduled job can be verified live while porting from PHP / FrankenPHP to Laravel for Rust.'}
                            </p>

                            <div className="card-bench border border-[var(--border)] flex flex-col gap-4">
                                <h2 className="text-title text-[var(--ink)]">
                                    {language === 'es' ? 'Contacto directo' : 'Get in Touch'}
                                </h2>

                                <a
                                    href="mailto:info@notakrista.com"
                                    className="button-cta focus-ring-signature bg-[var(--primary)] text-[var(--primary-ink)] w-full hover:opacity-90"
                                >
                                    {language === 'es' ? 'Enviar correo' : 'Send email'}
                                </a>

                                <div className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4">
                                    <a
                                        href="https://www.notakrista.com"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="focus-ring-signature font-mono text-xs text-[var(--accent)] hover:underline inline-flex items-center justify-center py-2 border border-[var(--border)] rounded-md hover:bg-[var(--surface-raised)]"
                                    >
                                        PROD (PHP) ↗
                                    </a>
                                    <a
                                        href="https://github.com/akrista"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="focus-ring-signature font-mono text-xs text-[var(--accent)] hover:underline inline-flex items-center justify-center py-2 border border-[var(--border)] rounded-md hover:bg-[var(--surface-raised)]"
                                    >
                                        GITHUB ↗
                                    </a>
                                </div>
                            </div>
                        </section>

                        <section className="w-full lg:w-7/12 flex flex-col gap-6">
                            <div className="card-bench border border-[var(--border)] flex flex-col gap-5">
                                <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
                                    <h2 className="text-title text-[var(--ink)]">
                                        {language === 'es' ? 'Hoja de ruta de migración' : 'Refactor Slices'}
                                    </h2>
                                    <span className="font-mono text-xs text-[var(--muted)]">Axum · Tokio · Postgres</span>
                                </div>

                                <ul className="flex flex-col gap-3">
                                    {slices.map((slice) => (
                                        <li
                                            key={slice.change}
                                            className="rounded-md bg-[var(--surface-raised)] border border-[var(--border)] px-4 py-3 flex flex-col gap-1.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                                                    {slice.change}
                                                </span>
                                                <span
                                                    className={
                                                        slice.state === 'active'
                                                            ? 'badge-chip bg-[var(--primary)] text-[var(--primary-ink)] font-semibold'
                                                            : 'badge-chip bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]'
                                                    }
                                                >
                                                    {slice.state}
                                                </span>
                                            </div>
                                            <p className="text-sm text-[var(--muted)]">{slice.scope}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>
                    </div>
                </main>
            </div>
        </>
    );
}

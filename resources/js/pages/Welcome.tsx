import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { useBenchPreferences } from '../layouts/GuestLayout';

interface SharedProps {
    homePhrases?: Record<string, string[]>;
    [key: string]: unknown;
}

const DIRECTORY_CARDS = [
    {
        href: '/character',
        enTitle: 'Character Sheet',
        esTitle: 'Hoja de Personaje',
        badge: 'LOADOUT / TECH STACK',
        enDesc: 'View active equipment configurations and item stat scaling.',
        esDesc: 'Ver configuraciones de equipamiento activo y escalado de atributos.',
    },
    {
        href: '/skills',
        enTitle: 'Skills & Talents',
        esTitle: 'Habilidades y Talentos',
        badge: 'ABILITIES / CORE SKILLS',
        enDesc: 'Check proficiency rankings for professional and casual attributes.',
        esDesc: 'Consulta los niveles de dominio para habilidades profesionales y casuales.',
    },
    {
        href: '/stats',
        enTitle: 'Stats & Achievements',
        esTitle: 'Estadísticas y Logros',
        badge: 'LADDERS / METRICS',
        enDesc: 'Browse project metrics, commit trackers, and unlocked achievements.',
        esDesc: 'Explora métricas de proyectos, registros de commits y logros de juego.',
    },
    {
        href: '/inventory',
        enTitle: 'Inventory Bag',
        esTitle: 'Bolsa de Inventario',
        badge: 'GEAR / SETUP',
        enDesc: 'Inspect hardware gear, software tools, and alchemy setup.',
        esDesc: 'Examina componentes físicos, herramientas de software y alquimia.',
    },
] as const;

const CONSULTING_SCOPES = [
    {
        enTitle: 'SQL / BI & Metabase Performance Audit',
        esTitle: 'Auditoría de Rendimiento SQL / BI y Metabase',
        enScope:
            'Execution plan tuning, index design, ETL/ELT pipeline cleanup, and executive reporting views across SQL Server and PostgreSQL.',
        esScope:
            'Optimización de planes de ejecución, diseño de índices, depuración de pipelines ETL/ELT y tableros ejecutivos en SQL Server y PostgreSQL.',
    },
    {
        enTitle: 'Laravel / Filament / Rust Internal Operations Portal',
        esTitle: 'Portal Operativo Interno en Laravel / Filament / Rust',
        enScope:
            'Role-gated back-of-house tools, financial reconciliations, transactional schemas, and WebAuthn/TOTP authentication.',
        esScope:
            'Herramientas internas con control de acceso por roles, conciliaciones financieras, esquemas transaccionales y autenticación WebAuthn/TOTP.',
    },
    {
        enTitle: 'Self-Hosted Docker & AI Automation Stack',
        esTitle: 'Infraestructura Docker Autohospedada y Automatización IA',
        enScope:
            'Hardened Linux container deployments, WireGuard/Traefik ingress, n8n workflow runners, and MCP agent integrations.',
        esScope:
            'Despliegues endurecidos de contenedores en Linux, ingreso con WireGuard/Traefik, flujos en n8n e integraciones MCP para agentes.',
    },
] as const;

const EXTRA_CHANNELS = [
    { label: 'WHATSAPP', href: 'https://wa.me/584142034875' },
    { label: 'TELEGRAM', href: 'https://t.me/Akrista' },
    { label: 'INSTAGRAM', href: 'https://instagram.com/notakrista' },
    { label: 'DISCORD', href: 'https://discord.com/users/Akrista#1410' },
    { label: 'YOUTUBE', href: 'https://www.youtube.com/@notakrista' },
    { label: 'X', href: 'https://x.com/notakrista' },
] as const;

export default function Welcome() {
    const { language } = useBenchPreferences();
    const { props } = usePage<SharedProps>();
    const phrases = props.homePhrases?.[language] ?? [];

    const [phraseIndex, setPhraseIndex] = useState(0);
    const [showMoreContacts, setShowMoreContacts] = useState(false);

    useEffect(() => {
        if (phrases.length <= 1) {
            return;
        }
        setPhraseIndex(Math.floor(Math.random() * phrases.length));
        const id = window.setInterval(() => {
            setPhraseIndex(Math.floor(Math.random() * phrases.length));
        }, 2500);
        return () => window.clearInterval(id);
    }, [language, phrases.length]);

    const currentAttribute = phrases[phraseIndex % Math.max(phrases.length, 1)] ?? '';

    return (
        <>
            <Head title="Jorge Thomas | Software Engineer" />

            <div className="w-full flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
                <section className="w-full lg:w-5/12 flex flex-col gap-8">
                    <div className="flex flex-col gap-4">
                        <h1 className="text-display text-[var(--ink)]">Jorge Thomas</h1>

                        <div className="min-h-8 flex items-center">
                            <p className="text-mono text-[var(--muted)] flex flex-wrap gap-1.5 items-center">
                                <span>{language === 'es' ? 'un ingeniero de software ' : 'a software engineer '}</span>
                                {currentAttribute && (
                                    <span className="text-[var(--primary)] border-b border-[var(--primary)] font-semibold transition-all duration-200 inline-block">
                                        {currentAttribute}
                                    </span>
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <div>
                            <span className="badge-chip bg-[var(--surface-raised)] text-[var(--ink)] border border-[var(--border)]">
                                <span className="size-2.5 rounded-full bg-[var(--accent)] inline-block" />
                                <span className="text-xs text-[var(--ink)] font-mono">
                                    {language === 'es' ? 'Disponible para proyectos' : 'Available for projects'}
                                </span>
                            </span>
                        </div>

                        <div className="flex flex-col gap-4">
                            <p className="text-body text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Lidero plataformas de ingeniería de datos y Business Intelligence mientras construyo aplicaciones web de producción con Laravel, Rust, Filament y React, cuidando el diseño relacional, el rendimiento de consultas y la infraestructura Linux en contenedores.'
                                    : 'I lead Business Intelligence and data engineering platforms while building production web applications in Laravel, Rust, Filament, and React, focusing on relational schema design, query performance, and containerized Linux infrastructure.'}
                            </p>
                            <p className="text-body text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Este sitio funciona como mi banco de trabajo digital: reúne mis herramientas en producción, contribuciones de código abierto y las actividades cotidianas detrás de la terminal.'
                                    : 'This site is my working bench: it houses my live tools, open-source kits, and the day-to-day life behind the terminal.'}
                            </p>
                        </div>

                        <div className="card-bench flex flex-col gap-4">
                            <h2 className="text-title text-[var(--ink)]">
                                {language === 'es' ? 'Contacto' : 'Get in Touch'}
                            </h2>

                            <div className="flex flex-col gap-2.5">
                                <a
                                    href="mailto:info@notakrista.com"
                                    className="button-cta bg-[var(--primary)] text-[var(--primary-ink)] focus-ring-signature font-bold text-center py-3 w-full transition-all hover:opacity-90 flex items-center justify-center gap-2"
                                >
                                    <svg className="size-4.5 fill-current shrink-0" viewBox="0 0 24 24">
                                        <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                                    </svg>
                                    <span>{language === 'es' ? 'ENVIAR CORREO' : 'SEND EMAIL'}</span>
                                </a>

                                <a
                                    href="https://cal.com/akrista/30min"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="button-cta border border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--surface-raised)] focus-ring-signature font-bold text-center py-2.5 w-full transition-all flex items-center justify-center gap-2"
                                >
                                    <span>
                                        {language === 'es' ? 'AGENDAR LLAMADA (30 MIN) ↗' : 'BOOK A 30-MIN CALL ↗'}
                                    </span>
                                </a>
                            </div>

                            <div className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4">
                                <a
                                    href="https://github.com/akrista"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="interactive-link focus-ring-signature font-mono text-[var(--accent)] hover:underline text-xs inline-flex items-center gap-1.5 justify-center py-2 border border-[var(--border)] rounded-md hover:bg-[var(--surface-raised)] transition-all"
                                >
                                    <span>GITHUB ↗</span>
                                </a>
                                <a
                                    href="https://linkedin.com/in/akrista"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="interactive-link focus-ring-signature font-mono text-[var(--accent)] hover:underline text-xs inline-flex items-center gap-1.5 justify-center py-2 border border-[var(--border)] rounded-md hover:bg-[var(--surface-raised)] transition-all"
                                >
                                    <span>LINKEDIN ↗</span>
                                </a>
                            </div>

                            <div className="text-center">
                                <button
                                    type="button"
                                    onClick={() => setShowMoreContacts((prev) => !prev)}
                                    aria-expanded={showMoreContacts}
                                    className="font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)] focus-ring-signature py-1 px-2 rounded hover:bg-[var(--surface-raised)] transition-all cursor-pointer"
                                >
                                    {showMoreContacts
                                        ? language === 'es'
                                            ? '[- Ocultar Canales]'
                                            : '[- Hide Channels]'
                                        : language === 'es'
                                          ? '[+ Más Canales]'
                                          : '[+ More Channels]'}
                                </button>
                            </div>

                            {showMoreContacts && (
                                <div className="grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3">
                                    {EXTRA_CHANNELS.map((ch) => (
                                        <a
                                            key={ch.label}
                                            href={ch.href}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="interactive-link focus-ring-signature font-mono text-[var(--accent)] hover:underline text-[11px] inline-flex items-center gap-1.5 justify-center py-1.5 border border-[var(--border)] rounded-md hover:bg-[var(--surface-raised)] transition-all"
                                        >
                                            <span>{ch.label}</span>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                <section className="w-full lg:w-7/12 flex flex-col gap-8">
                    <div className="card-bench flex flex-col gap-4">
                        <div className="flex flex-wrap justify-between items-baseline gap-2 border-b border-[var(--border)] pb-3">
                            <h2 className="text-title text-[var(--ink)] font-bold">
                                {language === 'es'
                                    ? 'Consultoría y Sprints de Alcance Fijo'
                                    : 'Consulting & Fixed-Scope Sprints'}
                            </h2>
                            <span className="text-label text-[var(--accent)]">
                                {language === 'es' ? 'DISPONIBLE PARA Q1 2027' : 'OPEN FOR Q1 2027'}
                            </span>
                        </div>

                        <div className="flex flex-col gap-3.5">
                            {CONSULTING_SCOPES.map((item) => (
                                <div key={item.enTitle} className="flex flex-col gap-1">
                                    <h3 className="text-mono text-xs font-bold text-[var(--ink)]">
                                        {language === 'es' ? item.esTitle : item.enTitle}
                                    </h3>
                                    <p className="text-body text-xs text-[var(--muted)] leading-relaxed">
                                        {language === 'es' ? item.esScope : item.enScope}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <p className="text-mono text-xs text-[var(--muted)] border-t border-[var(--border)] pt-3">
                            {language === 'es'
                                ? 'Consultas directas o alcances a medida: '
                                : 'Direct inquiries or custom scopes: '}
                            <a
                                href="https://cal.com/akrista/30min"
                                target="_blank"
                                rel="noreferrer"
                                className="text-[var(--accent)] hover:underline focus-ring-signature rounded"
                            >
                                cal.com/akrista/30min ↗
                            </a>
                            {' · '}
                            <a
                                href="mailto:info@notakrista.com"
                                className="text-[var(--accent)] hover:underline focus-ring-signature rounded"
                            >
                                info@notakrista.com
                            </a>
                        </p>
                    </div>

                    <div className="flex flex-col gap-6 w-full">
                        <h2 className="text-headline text-[var(--ink)]">
                            {language === 'es' ? 'Directorio del Taller' : 'Workbench Directory'}
                        </h2>

                        <div className="flex flex-col gap-4">
                            <Link
                                href="/foundry"
                                className="card-bench flex flex-col gap-2 focus-ring-signature hover:border-[var(--primary)] hover:bg-[var(--surface-raised)] transition-all"
                            >
                                <div className="flex justify-between items-center gap-2">
                                    <h3 className="text-title text-[var(--ink)] font-bold">
                                        {language === 'es' ? 'La Fundición' : 'The Foundry'}
                                    </h3>
                                    <span className="text-label text-[var(--accent)] font-semibold">
                                        ACTIVE WORKSHOP
                                    </span>
                                </div>
                                <p className="text-body text-sm text-[var(--muted)]">
                                    {language === 'es'
                                        ? 'Inspecciona herramientas, kits de código abierto y controladores de bases de datos.'
                                        : 'Inspect tools, open-source kits, and database schema controllers.'}
                                </p>
                            </Link>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                                {DIRECTORY_CARDS.map((card) => (
                                    <Link
                                        key={card.href}
                                        href={card.href}
                                        className="card-bench flex flex-col gap-2 focus-ring-signature hover:border-[var(--primary)] hover:bg-[var(--surface-raised)] transition-all"
                                    >
                                        <div className="flex justify-between items-center gap-2">
                                            <h3 className="text-title text-[var(--ink)] font-bold">
                                                {language === 'es' ? card.esTitle : card.enTitle}
                                            </h3>
                                            <span className="text-label text-[var(--muted)]">{card.badge}</span>
                                        </div>
                                        <p className="text-body text-sm text-[var(--muted)]">
                                            {language === 'es' ? card.esDesc : card.enDesc}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

import { Head } from '@inertiajs/react';

import { useBenchPreferences } from '../layouts/GuestLayout';

interface LiveStats {
    wakatimeTotalHours: string;
    wakatimeTopLanguage: string;
    wakatimeDailyAverage: string;
    githubPublicRepos: number;
    githubFollowers: number;
    steamLevel: number;
    syncedAt: string | null;
}

interface StatsProps {
    liveStats?: LiveStats;
}

const DEFAULT_LIVE_STATS: LiveStats = {
    wakatimeTotalHours: '4,591 hrs 38 mins',
    wakatimeTopLanguage: 'SQL (1,188 hrs)',
    wakatimeDailyAverage: '2 hrs 54 mins',
    githubPublicRepos: 152,
    githubFollowers: 108,
    steamLevel: 50,
    syncedAt: null,
};

const EDUCATION = [
    {
        studyEn: 'Philosophy Studies',
        studyEs: 'Estudios en Filosofía',
        institution: 'Universidad Central de Venezuela (UCV)',
        period: '2017',
    },
    {
        studyEn: 'Law Studies',
        studyEs: 'Estudios en Derecho',
        institution: 'Universidad Santa María (USM)',
        period: '2011 - 2014',
    },
] as const;

const CERTIFICATIONS = [
    {
        nameEn: 'EFSET English Certificate (C2 Proficient, 71/100)',
        nameEs: 'Certificado de Inglés EFSET (C2 Proficiente, 71/100)',
        issuer: 'EF SET · ID gvRLno',
        year: '2024',
    },
    {
        nameEn: 'AI for Programmers',
        nameEs: 'IA para Programadores',
        issuer: 'EducacionIT',
        year: '2025',
    },
    {
        nameEn: 'Data Analysis with Python & Foundational C#',
        nameEs: 'Análisis de Datos con Python y C# Fundamental',
        issuer: 'freeCodeCamp / Microsoft',
        year: '2024',
    },
    {
        nameEn: 'Liquibase Fundamentals Certification',
        nameEs: 'Certificación en Fundamentos de Liquibase',
        issuer: 'Liquibase',
        year: '2023',
    },
] as const;

const ACHIEVEMENTS = [
    {
        title: 'BI & Data Engineering Lead',
        titleEs: 'Líder de BI y Data Engineering',
        desc: 'Directing multi-client ETL/ELT pipelines, SQL Server query optimization, and executive BI platforms at TBTB Global.',
        descEs: 'Liderando pipelines ETL/ELT multi-cliente, optimización en SQL Server y plataformas ejecutivas de BI en TBTB Global.',
        unlocked: '2026-01',
        icon: '💼',
    },
    {
        title: 'Laravel for Rust Production Cutover',
        titleEs: 'Migración a Producción en Laravel for Rust',
        desc: 'Ported notakrista.com end-to-end from PHP 8.5 to Rust, Inertia v3, React 19, WebAuthn passkeys, and 142 RBAC gates.',
        descEs: 'Portó notakrista.com de extremo a extremo desde PHP 8.5 a Rust, Inertia v3, React 19, WebAuthn y 142 permisos RBAC.',
        unlocked: '2026-12-04',
        icon: '🦀',
    },
    {
        title: 'Bizkit Starter Kit Author',
        titleEs: 'Autor de Bizkit Starter Kit',
        desc: 'Shipped an open-source Laravel workspace starter kit with FrankenPHP, team tenancy, and Pest harnesses.',
        descEs: 'Publicó un kit de inicio open source para Laravel con FrankenPHP, multi-tenancy por equipos y suites en Pest.',
        unlocked: '2025-11-12',
        icon: '🏆',
    },
    {
        title: 'Bytebase & SQLChat Contributor',
        titleEs: 'Colaborador en Bytebase y SQLChat',
        desc: 'Merged upstream database schema tooling into Bytebase (v1.17.0) and Microsoft SQL Server adapter support into SQLChat.',
        descEs: 'Integró mejoras de esquemas en Bytebase (v1.17.0) y el adaptador de conexión para Microsoft SQL Server en SQLChat.',
        unlocked: 'Open Source',
        icon: '🏆',
    },
    {
        title: 'Warframe Spanish Localization',
        titleEs: 'Localización al Español de Warframe',
        desc: 'Translated over 15,000 strings with Digital Extremes for the Spanish release of Warframe.',
        descEs: 'Tradujo más de 15,000 cadenas junto a Digital Extremes para el lanzamiento en español de Warframe.',
        unlocked: '2013-08',
        icon: '🎮',
    },
    {
        title: 'Earthquake Recovery & Uptime',
        titleEs: 'Recuperación Sísmica y Continuidad',
        desc: 'Kept client pipelines online and documented structural home repairs after the June 24, 2026 Venezuela earthquake.',
        descEs: 'Mantuvo pipelines operativos y documentó la recuperación estructural tras el sismo del 24 de junio de 2026 en Venezuela.',
        unlocked: '2026-06-24',
        icon: '🛠️',
    },
] as const;

export default function Stats({ liveStats }: StatsProps) {
    const { language } = useBenchPreferences();
    const stats = liveStats ?? DEFAULT_LIVE_STATS;

    const businessMetrics = [
        {
            label: 'Systems & Operations Experience',
            labelEs: 'Experiencia en Sistemas y Operaciones',
            value: '10+ years / años',
        },
        {
            label: 'Technical Engineering Leadership',
            labelEs: 'Liderazgo Técnico de Ingeniería',
            value: '6+ years / años',
        },
        {
            label: 'Public GitHub Repositories',
            labelEs: 'Repositorios Públicos en GitHub',
            value: String(stats.githubPublicRepos),
        },
        {
            label: 'Merged Public Pull Requests',
            labelEs: 'Pull Requests Públicos Fusionados',
            value: '118+',
        },
        {
            label: 'Warframe Localized Strings',
            labelEs: 'Cadenas Localizadas en Warframe',
            value: '15,000+',
        },
        {
            label: 'EFSET English Proficiency',
            labelEs: 'Dominio de Inglés EFSET',
            value: 'C2 (71/100)',
        },
    ];

    const personalMetrics = [
        {
            label: 'WakaTime Tracked Hours',
            labelEs: 'Horas Registradas en WakaTime',
            value: stats.wakatimeTotalHours,
        },
        {
            label: 'Top WakaTime Language',
            labelEs: 'Lenguaje Principal en WakaTime',
            value: stats.wakatimeTopLanguage,
        },
        {
            label: 'WakaTime Daily Average',
            labelEs: 'Promedio Diario en WakaTime',
            value: stats.wakatimeDailyAverage,
        },
        {
            label: 'Steam Profile Level',
            labelEs: 'Nivel de Perfil en Steam',
            value: `LVL ${stats.steamLevel}`,
        },
        {
            label: 'GitHub Followers',
            labelEs: 'Seguidores en GitHub',
            value: String(stats.githubFollowers),
        },
        {
            label: 'Self-Hosted Containers (Contabo)',
            labelEs: 'Contenedores Autohospedados (Contabo)',
            value: '30+',
        },
    ];

    return (
        <>
            <Head title="Stats & Achievements | Jorge Thomas" />

            <div className="w-full flex flex-col gap-12">
                <div className="w-full flex flex-col lg:flex-row gap-8 items-start">
                    <section className="w-full lg:w-6/12 flex flex-col gap-6">
                        <div className="flex flex-col gap-2">
                            <h1 className="text-headline text-[var(--ink)]">
                                {language === 'es'
                                    ? 'Tabla Clasificatoria: Trayectoria Profesional'
                                    : 'Ranked Ladder: Professional Track Record'}
                            </h1>
                            <p className="text-mono text-xs text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Trayectoria verificable, estudios universitarios y certificaciones.'
                                    : 'Verifiable track record, university studies, and certifications.'}
                            </p>
                        </div>

                        <div className="card-bench rounded-lg p-6 flex flex-col gap-4">
                            <div className="flex flex-col gap-3.5">
                                {businessMetrics.map((metric) => (
                                    <div
                                        key={metric.label}
                                        className="flex items-end justify-between font-mono text-xs w-full"
                                    >
                                        <span className="text-[var(--muted)] pr-2">
                                            {language === 'es' ? metric.labelEs : metric.label}
                                        </span>
                                        <div className="flex-1 border-b border-dotted border-[var(--border)] mb-1" />
                                        <span className="text-[var(--ink)] font-bold pl-2">{metric.value}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-[var(--border)] pt-4 mt-2 flex flex-col gap-3">
                                <span className="text-label text-[var(--muted)]">
                                    {language === 'es' ? 'Educación Universitaria' : 'University Studies'}
                                </span>
                                <div className="flex flex-col gap-2.5">
                                    {EDUCATION.map((edu) => (
                                        <div key={edu.institution} className="flex flex-col gap-0.5">
                                            <div className="flex justify-between items-start font-mono text-xs text-[var(--ink)] font-bold gap-2">
                                                <span>{language === 'es' ? edu.studyEs : edu.studyEn}</span>
                                                <span className="text-[var(--primary)] shrink-0">{edu.period}</span>
                                            </div>
                                            <span className="text-mono text-[10px] text-[var(--muted)]">
                                                {edu.institution}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="border-t border-[var(--border)] pt-4 flex flex-col gap-3">
                                <span className="text-label text-[var(--muted)]">
                                    {language === 'es' ? 'Certificaciones Clave' : 'Key Certifications'}
                                </span>
                                <div className="flex flex-col gap-2.5">
                                    {CERTIFICATIONS.map((cert) => (
                                        <div key={cert.nameEn} className="flex flex-col gap-0.5">
                                            <div className="flex justify-between items-start font-mono text-xs text-[var(--ink)] font-bold gap-2">
                                                <span>{language === 'es' ? cert.nameEs : cert.nameEn}</span>
                                                <span className="text-[var(--primary)] shrink-0">{cert.year}</span>
                                            </div>
                                            <span className="text-mono text-[10px] text-[var(--muted)]">
                                                {cert.issuer}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="w-full lg:w-6/12 flex flex-col gap-6">
                        <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h2 className="text-headline text-[var(--ink)]">
                                    {language === 'es'
                                        ? 'Tabla Casual: Telemetría en Vivo'
                                        : 'Casual Ladder: Live Telemetry'}
                                </h2>
                                <span className="badge-chip bg-[var(--surface-raised)] border border-[var(--border)] text-[10px] text-[var(--accent)]">
                                    <span className="size-2 rounded-full bg-[var(--accent)] inline-block" />
                                    <span>
                                        {stats.syncedAt
                                            ? `${language === 'es' ? 'SYNC' : 'SYNCED'}: ${stats.syncedAt}`
                                            : language === 'es'
                                              ? 'WAKATIME · GITHUB · STEAM'
                                              : 'WAKATIME · GITHUB · STEAM'}
                                    </span>
                                </span>
                            </div>
                            <p className="text-mono text-xs text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Señales actualizadas desde WakaTime, GitHub y Steam junto a nuestra flota en Contabo.'
                                    : 'Live-synced signals from WakaTime, GitHub, and Steam alongside our Contabo container fleet.'}
                            </p>
                        </div>

                        <div className="card-bench rounded-lg p-6 flex flex-col gap-4">
                            <div className="flex flex-col gap-3.5">
                                {personalMetrics.map((metric) => (
                                    <div
                                        key={metric.label}
                                        className="flex items-end justify-between font-mono text-xs w-full"
                                    >
                                        <span className="text-[var(--muted)] pr-2">
                                            {language === 'es' ? metric.labelEs : metric.label}
                                        </span>
                                        <div className="flex-1 border-b border-dotted border-[var(--border)] mb-1" />
                                        <span className="text-[var(--ink)] font-bold pl-2">{metric.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                </div>

                <section className="w-full flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <h2 className="text-headline text-[var(--ink)]">
                            {language === 'es' ? 'Logros Desbloqueados' : 'Achievements Unlocked'}
                        </h2>
                        <p className="text-mono text-xs text-[var(--muted)]">
                            {language === 'es'
                                ? 'Hitos reales combinados del banco de trabajo profesional y casual.'
                                : 'Real milestones across professional engineering, open source, and life.'}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        {ACHIEVEMENTS.map((ach) => (
                            <div
                                key={ach.title}
                                className="card-bench rounded-lg p-5 flex items-start gap-4 hover:border-[var(--primary)] transition-all"
                            >
                                <div className="shrink-0 size-10 rounded-full border border-[var(--primary)] bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] font-mono text-lg">
                                    {ach.icon}
                                </div>

                                <div className="flex-1 flex flex-col gap-1.5">
                                    <div className="flex justify-between items-baseline gap-2 flex-wrap">
                                        <h3 className="text-sm font-bold text-[var(--ink)]">
                                            {language === 'es' ? ach.titleEs : ach.title}
                                        </h3>
                                        <span className="text-mono text-[9px] text-[var(--primary)] font-semibold">
                                            {ach.unlocked}
                                        </span>
                                    </div>
                                    <p className="text-body text-[11px] text-[var(--muted)] leading-normal">
                                        {language === 'es' ? ach.descEs : ach.desc}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </>
    );
}

import { Head } from '@inertiajs/react';

import { useBenchPreferences } from '../layouts/GuestLayout';

const BUSINESS_METRICS = [
    { label: 'Years of Laravel Experience', labelEs: 'Años de Experiencia en Laravel', value: '5+ years / años' },
    { label: 'Shipped Client Projects', labelEs: 'Proyectos Entregados a Clientes', value: '20+' },
    { label: 'Merged Pull Requests', labelEs: 'Pull Requests Fusionados', value: '150+' },
    { label: 'Test Coverage Minimum', labelEs: 'Cobertura Mínima de Pruebas', value: '100% target' },
    { label: 'Filament Panels Built', labelEs: 'Paneles de Filament Creados', value: '12+' },
    { label: 'System Reliability Target', labelEs: 'Objetivo de Confiabilidad de Sistemas', value: '99.99% Uptime' },
] as const;

const PERSONAL_METRICS = [
    { label: 'Wakatime Coding Time', labelEs: 'Tiempo de Codificación Wakatime', value: '1,423 hrs' },
    { label: 'Steam Level', labelEs: 'Nivel de Steam', value: 'LVL 48' },
    { label: 'RetroAchievements Points', labelEs: 'Puntos RetroAchievements', value: '12,450 pts' },
    { label: 'Estimated Coffee Brewed', labelEs: 'Café Preparado Estimado', value: '850+ cups / tazas' },
    { label: 'Local Server Uptime', labelEs: 'Uptime de Servidor Local', value: '99.8%' },
    { label: 'Total Commits (2026)', labelEs: 'Commits Totales (2026)', value: '3,420+' },
] as const;

const ACHIEVEMENTS = [
    {
        title: 'Production Shipped',
        titleEs: 'Entregado a Producción',
        desc: 'Deployed high-traffic APIs and database setups to AWS, Contabo, and Laravel Cloud.',
        descEs: 'Desplegó APIs de alto tráfico y bases de datos en AWS, Contabo y Laravel Cloud.',
        unlocked: 'Persistent',
        icon: '💼',
    },
    {
        title: 'Bizkit Starter Unlocked',
        titleEs: 'Bizkit Starter Desbloqueado',
        desc: 'Successfully crafted and released a Laravel workspace starter kit.',
        descEs: 'Creó y lanzó con éxito un kit de inicio para espacios de trabajo Laravel.',
        unlocked: '2025-11-12',
        icon: '🏆',
    },
    {
        title: 'Open Source Contributor',
        titleEs: 'Colaborador de Código Abierto',
        desc: 'Contributed key features to Bytebase repository during launch cycles.',
        descEs: 'Aportó características clave al repositorio de Bytebase durante ciclos de lanzamiento.',
        unlocked: '2025-08-05',
        icon: '🏆',
    },
    {
        title: 'Refactoring Wizard',
        titleEs: 'Mago de la Refactorización',
        desc: 'Successfully migrated legacy code bases into modern, testable PHP and Rust applications.',
        descEs: 'Migró con éxito bases de código heredadas a aplicaciones PHP y Rust modernas y probables.',
        unlocked: 'Persistent',
        icon: '💼',
    },
    {
        title: 'Earthquake Resilience',
        titleEs: 'Resiliencia ante Terremotos',
        desc: 'Maintained repository commits and code execution during the Venezuela June 2026 earthquake.',
        descEs: 'Mantuvo commits y ejecución de código durante el terremoto de Venezuela en junio de 2026.',
        unlocked: '2026-06-25',
        icon: '🏆',
    },
    {
        title: 'Panel Architect',
        titleEs: 'Arquitecto de Paneles',
        desc: 'Crafted complex custom layouts, action sheets, and resources for operational dashboards.',
        descEs: 'Diseñó layouts complejos, hojas de acción y recursos para tableros operativos.',
        unlocked: 'Persistent',
        icon: '💼',
    },
] as const;

export default function Stats() {
    const { language } = useBenchPreferences();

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
                                    ? 'Estadísticas de ingeniería, proyectos entregados y credenciales.'
                                    : 'Engineering statistics, shipped projects, and credentials.'}
                            </p>
                        </div>

                        <div className="card-bench rounded-lg p-6 flex flex-col gap-4">
                            <div className="flex flex-col gap-3.5">
                                {BUSINESS_METRICS.map((metric) => (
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
                                    {language === 'es' ? 'Educación' : 'Education'}
                                </span>
                                <div className="flex flex-col gap-1">
                                    <div className="flex justify-between items-start font-mono text-xs text-[var(--ink)] font-bold">
                                        <span>
                                            {language === 'es'
                                                ? 'Ingeniería de Sistemas'
                                                : 'Bachelor of Systems Engineering'}
                                        </span>
                                        <span className="text-[var(--primary)] shrink-0">2016 - 2021</span>
                                    </div>
                                    <span className="text-mono text-[10px] text-[var(--muted)]">UNEFA</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="w-full lg:w-6/12 flex flex-col gap-6">
                        <div className="flex flex-col gap-2">
                            <h2 className="text-headline text-[var(--ink)]">
                                {language === 'es'
                                    ? 'Tabla Casual: Métricas Personales y Pasatiempos'
                                    : 'Casual Ladder: Personal Metrics & Hobbies'}
                            </h2>
                            <p className="text-mono text-xs text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Estadísticas casuales y logs de juego.'
                                    : 'Hobby metrics & activity stats.'}
                            </p>
                        </div>

                        <div className="card-bench rounded-lg p-6 flex flex-col gap-4">
                            <div className="flex flex-col gap-3.5">
                                {PERSONAL_METRICS.map((metric) => (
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
                                ? 'Hitos y medallas combinadas del banco de trabajo profesional y casual.'
                                : 'Combined milestones and medals from the professional & casual workbench.'}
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

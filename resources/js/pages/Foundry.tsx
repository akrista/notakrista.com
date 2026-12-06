import { Head, Link } from '@inertiajs/react';

import { useBenchPreferences } from '../layouts/GuestLayout';

interface Project {
    name: string;
    nameEs: string;
    type: string;
    typeEs: string;
    url: string;
    external: boolean;
    desc: string;
    descEs: string;
    tech: string[];
}

const PROJECTS: Project[] = [
    {
        name: 'notakrista.com',
        nameEs: 'notakrista.com',
        type: 'Workbench',
        typeEs: 'Taller',
        url: 'https://github.com/akrista/notakrista.com',
        external: true,
        desc: 'Full-stack personal workbench, public budget ledger, equipment inventory, and WebAuthn admin portal ported from PHP to Rust.',
        descEs: 'Banco de trabajo personal full-stack, libro mayor público, inventario de equipamiento y portal administrativo con WebAuthn portado de PHP a Rust.',
        tech: ['Rust', 'Laravel for Rust', 'Inertia v3', 'React 19', 'PostgreSQL'],
    },
    {
        name: 'todoticket calculator',
        nameEs: 'calculadora todoticket',
        type: 'Tool',
        typeEs: 'Herramienta',
        url: '/todoticket',
        external: false,
        desc: 'A local voucher and balance calculator tailored for Venezuelan employees, maximizing efficiency for salary ticket cards.',
        descEs: 'Calculadora local de vales y saldos diseñada para empleados venezolanos, optimizando el uso de tarjetas de ticket alimentario.',
        tech: ['Rust', 'Laravel for Rust', 'Inertia v3', 'Tailwind CSS'],
    },
    {
        name: 'bizkit starter kit',
        nameEs: 'bizkit starter kit',
        type: 'Open Source',
        typeEs: 'Código Abierto',
        url: 'https://github.com/akrista/bizkit',
        external: true,
        desc: 'A premium, opinionated starter kit for Laravel applications including workspace structures, preset test harnesses, and code generators.',
        descEs: 'Un kit de inicio premium para aplicaciones Laravel, que incluye estructuras de espacio de trabajo, arneses de prueba preestablecidos y generadores de código.',
        tech: ['Laravel 13', 'Pest v4', 'GitHub Actions'],
    },
    {
        name: 'rockery',
        nameEs: 'rockery',
        type: 'Knowledge Base',
        typeEs: 'Base de Conocimientos',
        url: 'https://rockery.notakrista.com',
        external: true,
        desc: 'My personal knowledge base and blog built with Quartz, mapping technical notes, thoughts, and writings.',
        descEs: 'Mi base de conocimientos y blog personal desarrollado con Quartz, recopilando notas técnicas, pensamientos y escritos.',
        tech: ['Quartz', 'Markdown', 'Git'],
    },
    {
        name: 'bytebase contributions',
        nameEs: 'bytebase contributions',
        type: 'Collaboration',
        typeEs: 'Colaboración',
        url: 'https://github.com/bytebase/bytebase/releases/tag/1.17.0',
        external: true,
        desc: 'Contributed code to Bytebase, an open-source database schema change management tool, during the launch cycle for v1.17.0.',
        descEs: 'Aportaciones de código a Bytebase, una herramienta de código abierto para la gestión de cambios en bases de datos, durante el ciclo v1.17.0.',
        tech: ['Go', 'SQL', 'Database Schema'],
    },
    {
        name: 'sqlchat contribution',
        nameEs: 'colaboración en sqlchat',
        type: 'Collaboration',
        typeEs: 'Colaboración',
        url: 'https://github.com/sqlchat/sqlchat/pull/33',
        external: true,
        desc: 'Contributed code to SQLChat to add support for Microsoft SQL Server (MSSQL) databases, creating a new connection adapter and integrating it into the client.',
        descEs: 'Colaboración en SQLChat para añadir soporte a bases de datos Microsoft SQL Server (MSSQL), creando un nuevo adaptador de conexión e integrándolo en el cliente.',
        tech: ['TypeScript', 'Next.js', 'MSSQL', 'SQL'],
    },
    {
        name: 'Immich Backgrounds Gallery',
        nameEs: 'Galería de Fondos de Immich',
        type: 'backgrounds',
        typeEs: 'fondos',
        url: 'https://img.notakrista.com/share/t5lqpc6yCwbEwD8GRfa9r9Ed8CbCTXsJ12HkLeRCckSUhuz_mWCw2Y3HnKyMvG2qmjg',
        external: true,
        desc: 'A shared Immich photo gallery containing backgrounds, setup logs, and curated photography from my personal workshop setup.',
        descEs: 'Galería fotográfica compartida en Immich que contiene fondos de pantalla, registros de configuraciones y fotografía de mi taller.',
        tech: ['Immich', 'Photography', 'Self-Hosted'],
    },
];

export default function Foundry() {
    const { language } = useBenchPreferences();

    return (
        <>
            <Head title="The Foundry | Jorge Thomas" />

            <div className="w-full flex flex-col gap-8">
                <div className="w-full border-b border-[var(--border)] pb-4 flex flex-col gap-2">
                    <h1 className="text-headline text-[var(--ink)]">
                        {language === 'es' ? 'La Fundición' : 'The Foundry'}
                    </h1>
                    <p className="text-mono text-xs text-[var(--muted)]">
                        {language === 'es'
                            ? 'La forja donde se da forma al código, se construyen kits de código abierto y se crean herramientas.'
                            : 'The forge where code is shaped, open-source kits are constructed, and tools are crafted.'}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                    {PROJECTS.map((project) => {
                        const content = (
                            <>
                                <div className="flex flex-col gap-2">
                                    <div className="flex justify-between items-start gap-3">
                                        <h2 className="text-title text-[var(--ink)] font-bold">
                                            <span>{language === 'es' ? project.nameEs : project.name}</span>
                                            {project.external && <span> ↗</span>}
                                        </h2>
                                        <span className="text-mono text-[10px] text-[var(--accent)] font-semibold uppercase tracking-wider shrink-0">
                                            {language === 'es' ? project.typeEs : project.type}
                                        </span>
                                    </div>
                                    <p className="text-body text-sm text-[var(--muted)] leading-relaxed">
                                        {language === 'es' ? project.descEs : project.desc}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {project.tech.map((tag) => (
                                        <span
                                            key={tag}
                                            className="text-mono text-[9px] px-2 py-0.5 rounded bg-[var(--surface-raised)] text-[var(--ink)] border border-[var(--border)]"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </>
                        );

                        const cardClass =
                            'card-bench flex flex-col justify-between gap-4 focus-ring-signature hover:border-[var(--primary)] hover:bg-[var(--surface-raised)] transition-all';

                        return project.external ? (
                            <a
                                key={project.name}
                                href={project.url}
                                target="_blank"
                                rel="noreferrer"
                                className={cardClass}
                            >
                                {content}
                            </a>
                        ) : (
                            <Link key={project.name} href={project.url} className={cardClass}>
                                {content}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

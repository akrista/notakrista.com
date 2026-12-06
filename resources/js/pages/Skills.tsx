import { Head } from '@inertiajs/react';

import { useBenchPreferences } from '../layouts/GuestLayout';

interface Skill {
    name: string;
    nameEs: string;
    level: number;
    type: string;
    typeEs: string;
    desc: string;
    descEs: string;
}

interface SkillsProps {
    steamLevel?: number;
}

const BUSINESS_SKILLS: Skill[] = [
    {
        name: 'Data Engineering & BI',
        nameEs: 'Ingeniería de Datos y BI',
        level: 95,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Relational schema design, automated ETL/ELT pipelines, T-SQL and PostgreSQL query tuning, Metabase, and ClicData.',
        descEs: 'Diseño de esquemas relacionales, pipelines ETL/ELT automatizados, optimización en T-SQL y PostgreSQL, Metabase y ClicData.',
    },
    {
        name: 'Backend Architecture (PHP & Rust)',
        nameEs: 'Arquitectura Backend (PHP y Rust)',
        level: 95,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Expertise in modern PHP 8.x and Rust development, clean design patterns, and solid API designs.',
        descEs: 'Experto en desarrollo PHP 8.x y Rust moderno, patrones de diseño limpios y diseño sólido de APIs.',
    },
    {
        name: 'Laravel Framework Mastery',
        nameEs: 'Dominio de Laravel',
        level: 95,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Deep usage of Service Container, Eloquent / Models, Queues, Reverb, and Horizon monitoring across PHP and Rust.',
        descEs: 'Uso completo del contenedor de servicios, modelos, colas, Reverb y monitoreo tanto en PHP como en Rust.',
    },
    {
        name: 'Frontend Engineering',
        nameEs: 'Ingeniería Frontend',
        level: 88,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Proficient in Inertia + React, Livewire reactive flows, Alpine.js scripts, and Tailwind CSS design systems.',
        descEs: 'Competente en Inertia + React, flujos reactivos de Livewire, scripts de Alpine.js y sistemas Tailwind CSS.',
    },
    {
        name: 'Filament PHP Panel Build',
        nameEs: 'Desarrollo en Filament PHP',
        level: 90,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Fast assembly of data resources, complex forms, custom table actions, and permission gates.',
        descEs: 'Rápida creación de recursos de datos, formularios complejos, acciones personalizadas y filtros de permisos.',
    },
    {
        name: 'Database Optimization',
        nameEs: 'Optimización de Base de Datos',
        level: 82,
        type: 'Passive',
        typeEs: 'Pasiva',
        desc: 'Optimizing SQL index usage, query plans, relationships eager loading, and key-value buffers.',
        descEs: 'Optimización del uso de índices SQL, planes de consulta, carga ansiosa y búferes clave-valor.',
    },
    {
        name: 'Systems & DevOps Infrastructure',
        nameEs: 'Sistemas e Infraestructura DevOps',
        level: 90,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Hardened Linux servers, Docker and Podman fleets, WireGuard/Pangolin ingress, Traefik, and CI/CD pipelines.',
        descEs: 'Servidores Linux endurecidos, flotas en Docker y Podman, ingreso con WireGuard/Pangolin, Traefik y pipelines CI/CD.',
    },
    {
        name: 'Testing & Quality Assurance',
        nameEs: 'Pruebas y Control de Calidad',
        level: 85,
        type: 'Passive',
        typeEs: 'Pasiva',
        desc: 'Strict code coverage enforcement using Cargo integration tests and Pest/PHPUnit suites.',
        descEs: 'Estricto cumplimiento de cobertura de código usando pruebas de integración en Cargo y suites Pest/PHPUnit.',
    },
];

const PERSONAL_SKILLS: Skill[] = [
    {
        name: 'Language: Spanish',
        nameEs: 'Idioma: Español',
        level: 100,
        type: 'Passive',
        typeEs: 'Pasiva',
        desc: 'Native speaker. Capable of complex technical and cultural communications.',
        descEs: 'Hablante nativo. Capaz de comunicaciones técnicas y culturales complejas.',
    },
    {
        name: 'Language: English',
        nameEs: 'Idioma: Inglés',
        level: 95,
        type: 'Passive',
        typeEs: 'Pasiva',
        desc: 'Full professional proficiency (EFSET C2 Proficient, 71/100). Daily stakeholder and engineering communication.',
        descEs: 'Competencia profesional completa (EFSET C2 Proficiente, 71/100). Comunicación técnica y ejecutiva diaria.',
    },
    {
        name: 'Gaming Proficiency',
        nameEs: 'Destreza en Juegos',
        level: 88,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Specialized in retro platformers, RPG loops, and metroidvania maps. Steam Level 50.',
        descEs: 'Especialista en juegos de plataformas retro, bucles de RPG y mapas de metroidvanias. Nivel 50 de Steam.',
    },
    {
        name: 'Coffee Brewing (Alchemy)',
        nameEs: 'Preparación de Café',
        level: 75,
        type: 'Active',
        typeEs: 'Activa',
        desc: 'Skilled in immersion extraction (AeroPress, French Press) and precise water-to-coffee ratios.',
        descEs: 'Experto en extracción de inmersión y ratios precisos de agua y café.',
    },
    {
        name: 'DIY Hardware Hacks',
        nameEs: 'Hardware Casero',
        level: 45,
        type: 'Passive',
        typeEs: 'Pasiva',
        desc: 'Basic soldering, Raspberry Pi home automation, and network server tinkering.',
        descEs: 'Soldadura básica, automatización del hogar con Raspberry Pi y servidores de red locales.',
    },
    {
        name: 'Adaptability & Survival',
        nameEs: 'Adaptabilidad y Supervivencia',
        level: 90,
        type: 'Passive',
        typeEs: 'Pasiva',
        desc: 'High resilience in unexpected challenges. Handles high-stress debugs and life events calmly.',
        descEs: 'Alta resiliencia en desafíos inesperados. Maneja depuraciones complejas y eventos de la vida con calma.',
    },
];

export default function Skills({ steamLevel = 50 }: SkillsProps) {
    const { language } = useBenchPreferences();
    const personalSkills = PERSONAL_SKILLS.map((skill) =>
        skill.name === 'Gaming Proficiency'
            ? {
                  ...skill,
                  desc: `Specialized in retro platformers, RPG loops, and metroidvania maps. Steam Level ${steamLevel}.`,
                  descEs: `Especialista en juegos de plataformas retro, bucles de RPG y mapas de metroidvanias. Nivel ${steamLevel} de Steam.`,
              }
            : skill,
    );

    return (
        <>
            <Head title="Skills & Attributes | Jorge Thomas" />

            <div className="w-full flex flex-col gap-12">
                <div className="flex flex-col gap-2 border-b border-[var(--border)] pb-4">
                    <h1 className="text-headline text-[var(--ink)]">
                        {language === 'es'
                            ? 'Habilidades y Atributos: Capacidades Técnicas y Personales'
                            : 'Skills & Attributes: Technical & Personal Capabilities'}
                    </h1>
                    <p className="text-mono text-xs text-[var(--muted)]">
                        {language === 'es'
                            ? 'Niveles de dominio que representan capacidades activas de ingeniería y personales.'
                            : 'Proficiency rankings representing active engineering and personal capabilities.'}
                    </p>
                </div>

                <div className="w-full flex flex-col gap-8">
                    <div className="flex flex-col gap-4">
                        <h2 className="text-title text-[var(--primary)] border-b border-[var(--border)] pb-2 uppercase text-label">
                            {language === 'es' ? 'Pila Profesional (Ranked)' : 'Professional Stack (Ranked)'}
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                            {BUSINESS_SKILLS.map((skill) => (
                                <div key={skill.name} className="card-bench rounded-lg p-5 flex flex-col gap-4">
                                    <div className="flex justify-between items-start gap-3">
                                        <div className="flex flex-col">
                                            <span className="text-label text-[var(--muted)]">
                                                {language === 'es' ? skill.typeEs : skill.type}
                                            </span>
                                            <h3 className="text-sm font-bold text-[var(--ink)]">
                                                {language === 'es' ? skill.nameEs : skill.name}
                                            </h3>
                                        </div>
                                        <div className="flex items-baseline gap-0.5 text-mono shrink-0">
                                            <span className="text-[9px] text-[var(--muted)]">
                                                {language === 'es' ? 'NIV' : 'LVL'}
                                            </span>
                                            <span className="text-base font-bold text-[var(--primary)]">
                                                {skill.level}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="w-full h-2.5 bg-[var(--surface-raised)] border border-[var(--border)] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[var(--primary)]"
                                            style={{ width: `${skill.level}%` }}
                                        />
                                    </div>
                                    <p className="text-body text-[11px] text-[var(--muted)] leading-relaxed">
                                        {language === 'es' ? skill.descEs : skill.desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <h2 className="text-title text-[var(--accent)] border-b border-[var(--border)] pb-2 uppercase text-label">
                            {language === 'es' ? 'Habilidades Personales (Casual)' : 'Life & Hobby Skills (Casual)'}
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                            {personalSkills.map((skill) => (
                                <div key={skill.name} className="card-bench rounded-lg p-5 flex flex-col gap-4">
                                    <div className="flex justify-between items-start gap-3">
                                        <div className="flex flex-col">
                                            <span className="text-mono text-[9px] text-[var(--muted)] uppercase">
                                                {language === 'es' ? skill.typeEs : skill.type}
                                            </span>
                                            <h3 className="text-sm font-bold text-[var(--ink)]">
                                                {language === 'es' ? skill.nameEs : skill.name}
                                            </h3>
                                        </div>
                                        <div className="flex items-baseline gap-0.5 text-mono shrink-0">
                                            <span className="text-[9px] text-[var(--muted)]">
                                                {language === 'es' ? 'NIV' : 'LVL'}
                                            </span>
                                            <span className="text-base font-bold text-[var(--accent)]">
                                                {skill.level}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="w-full h-2.5 bg-[var(--surface-raised)] border border-[var(--border)] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[var(--accent)]"
                                            style={{ width: `${skill.level}%` }}
                                        />
                                    </div>
                                    <p className="text-body text-[11px] text-[var(--muted)] leading-relaxed">
                                        {language === 'es' ? skill.descEs : skill.desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="card-bench rounded-lg p-6 w-full bg-[var(--surface)] mt-4">
                    <div className="flex items-center gap-3 mb-2">
                        <span className="size-2 rounded-full bg-[var(--accent)] animate-pulse" />
                        <span className="text-mono text-xs uppercase text-[var(--accent)] font-semibold">
                            {language === 'es' ? 'Rasgos Pasivos / Buffs' : 'Passive Traits / Buffs'}
                        </span>
                    </div>
                    <p className="text-body text-sm text-[var(--muted)]">
                        {language === 'es'
                            ? 'Impulsado por logs de desarrollo público y proyectos secundarios. Obtiene multiplicadores de experiencia a través de commits diarios y exploración de código activo.'
                            : 'Driven by public build logs and side-project sandboxes. Earns experience multipliers through daily commits and active code exploration.'}
                    </p>
                </div>
            </div>
        </>
    );
}

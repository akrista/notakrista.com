import { Head } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { type Language, useBenchPreferences } from '../layouts/GuestLayout';

interface DonationAccount {
    id: string;
    name: string;
    currency: string;
    donation_url: string | null;
    donation_address: string | null;
    donation_account_number: string | null;
    donation_aba: string | null;
    donation_swift: string | null;
    donation_id_cedula: string | null;
    donation_instructions: string | null;
    donation_qr_image: string | null;
}

interface CategoryBreakdown {
    slug: string;
    name: string;
    icon: string | null;
    color_token: string | null;
    spent: number;
    count: number;
}

interface PreviousMonth {
    year_month: string;
    label: string;
    income: number;
    spent: number;
}

interface Snapshot {
    year_month: string;
    month_label: string;
    display_currency: string;
    totals: {
        income: number;
        spent: number;
        net: number;
    };
    categories: CategoryBreakdown[];
    previous_months: PreviousMonth[];
}

interface Props {
    donationAccounts: DonationAccount[];
    snapshot: Snapshot | null;
    targetGoal: number;
}

const TRANSLATIONS: Record<
    Language,
    {
        title: string;
        subtitle: string;
        appeal_title: string;
        appeal_badge: string;
        appeal_body: string;
        appeal_log_label: string;
        vps_title: string;
        vps_body: string;
        living_title: string;
        living_body: string;
        active_channels_title: string;
        active_channels_subtitle: string;
        gratitude_title: string;
        gratitude_body: string;
        blog_title: string;
        blog_body: string;
        others_need_title: string;
        others_need_body: string;
        others_need_link_label: string;
        tierra_viva_preamble: string;
        tierra_viva_toggle: string;
        tierra_viva_bullets: string[];
        tierra_viva_instagram_label: string;
        tierra_viva_mispidi_label: string;
        tierra_viva_unidos2give_label: string;
        copy_button: string;
        copied_button: string;
        scan_to_pay: string;
        no_channels: string;
        budget_transparency_title: string;
        budget_transparency_subtitle: string;
        net: string;
        income: string;
        spent: string;
        by_category: string;
        last_3_months: string;
        contact_title: string;
        contact_body: string;
        fields: {
            account: string;
            aba: string;
            swift: string;
            id_cedula: string;
            url: string;
            address: string;
        };
        goal_title: string;
        goal_subtitle: string;
        goal_needed: string;
        goal_accomplished: string;
        goal_surplus: string;
        no_transactions: string;
    }
> = {
    en: {
        title: 'Support my Life & Open Source',
        subtitle: 'Ongoing contributions for hosting maintenance, open-source development, and living expenses.',
        appeal_title: 'June 2026 Earthquake Recovery (Closed)',
        appeal_badge: 'HISTORICAL LOG',
        appeal_body:
            'Following the June 24, 2026 earthquake in Venezuela, community contributions helped cover emergency plumbing isolation and structural stabilization at home. The emergency relief campaign is now closed; thank you to everyone who stepped in. Full chronological repair logs remain archived on Rockery.',
        appeal_log_label: 'Read recovery logs on Rockery ↗',
        vps_title: 'VPS & Server Maintenance',
        vps_body:
            'Help keep the self-hosted services, databases, and open-source tools running on our monthly Contabo VPS infrastructure.',
        living_title: 'Open-Source & Living Support',
        living_body:
            'Optional ongoing tips that help sustain independent open-source maintenance, technical writing, and day-to-day living expenses.',
        active_channels_title: 'Active Support Channels',
        active_channels_subtitle: 'Choose a channel that works for you. Copy details with a single click.',
        gratitude_title: 'Gratitude & Future Features',
        gratitude_body:
            'I am designing a tier-based gratitude system. In the future, supporters will enjoy premium features on our platform (currently a blank promise of thanks).',
        blog_title: 'Follow Our Situation',
        blog_body: 'I share detailed updates on our recovery and projects on my blog: rockery.notakrista.com.',
        others_need_title: 'People in More Need',
        others_need_body:
            'Please remember there are people in far more critical situations in places like La Guaira and Morón who urgently need your support.',
        others_need_link_label: 'Donate safely at DonarSeguro.com ↗',
        tierra_viva_preamble:
            "Tierra Viva can now also receive your contribution in bolívares. There is still much to do. Let's join our hands!",
        tierra_viva_toggle: 'What Tierra Viva did in Puerto Cabello',
        tierra_viva_bullets: [
            'Tierra Viva identified around 150 families affected, 40 of them in need of priority attention.',
            'Volunteer groups were activated alongside an active shelter at Liceo Jesús Manuel Subero.',
            "The effort brought in allied organizations such as Cáritas, L'école Cuisine, and Carabobo scout groups.",
            'A donation platform was set up so support reaches where it is needed.',
        ],
        tierra_viva_instagram_label: 'See on Instagram ↗',
        tierra_viva_mispidi_label: 'Donate in Bs via Mispidi ↗',
        tierra_viva_unidos2give_label: 'Donate internationally ↗',
        copy_button: 'Copy',
        copied_button: 'Copied!',
        scan_to_pay: 'Scan to pay',
        no_channels: 'No active channels configured. Check back soon.',
        budget_transparency_title: 'Budget Transparency',
        budget_transparency_subtitle:
            'Here is a public view of our monthly income and expenses to maintain absolute transparency.',
        net: 'Net',
        income: 'Income',
        spent: 'Spent',
        by_category: 'Spent by Category',
        last_3_months: 'Last 3 Months',
        contact_title: 'Get in Touch',
        contact_body:
            'For consulting inquiries, collaborations, or direct questions, reach out via info@notakrista.com or book a 30-minute call on Cal.com.',
        fields: {
            account: 'Account Number',
            aba: 'ABA Routing',
            swift: 'SWIFT Code',
            id_cedula: 'ID / Cédula',
            url: 'URL Link',
            address: 'Donation Address',
        },
        goal_title: 'Monthly Goal Progress',
        goal_subtitle: 'Tracking contributions against our utility, server, and living costs.',
        goal_needed: 'needed to reach goal',
        goal_accomplished: 'accomplished',
        goal_surplus: 'surplus reached',
        no_transactions: 'No public transactions recorded yet this month.',
    },
    es: {
        title: 'Apoya mi Vida y Trabajo Open Source',
        subtitle:
            'Contribuciones continuas para mantenimiento de hosting, desarrollo open source y gastos de manutención.',
        appeal_title: 'Recuperación del Sismo de Junio 2026 (Cerrada)',
        appeal_badge: 'REGISTRO HISTÓRICO',
        appeal_body:
            'Tras el sismo del 24 de junio de 2026 en Venezuela, los aportes recibidos permitieron cubrir el sellado urgente de tuberías y la estabilización estructural en casa. La campaña de emergencia ya concluyó; gracias a cada persona que tendió la mano. Las bitácoras completas de reparación siguen publicadas en Rockery.',
        appeal_log_label: 'Leer bitácora de recuperación en Rockery ↗',
        vps_title: 'Mantenimiento de VPS y Servidores',
        vps_body:
            'Ayuda a sostener los servicios autohospedados, bases de datos y herramientas de código abierto en nuestra infraestructura mensual en Contabo.',
        living_title: 'Código Abierto y Manutención',
        living_body:
            'Aportes voluntarios continuos que respaldan el mantenimiento de proyectos de código abierto, documentación técnica y gastos cotidianos.',
        active_channels_title: 'Canales de Apoyo Activos',
        active_channels_subtitle: 'Elige el canal que mejor te funcione. Copia los datos con un solo clic.',
        gratitude_title: 'Gratitud y Futuras Funciones',
        gratitude_body:
            'Estoy diseñando un sistema de agradecimiento por niveles. En el futuro, los colaboradores disfrutarán de funciones premium en nuestra plataforma (por ahora es solo una promesa de agradecimiento en blanco).',
        blog_title: 'Sigue Nuestra Situación',
        blog_body:
            'Comparto actualizaciones detalladas sobre nuestra recuperación y proyectos en mi blog: rockery.notakrista.com.',
        others_need_title: 'Personas con Mayor Necesidad',
        others_need_body:
            'Por favor, recuerda que hay personas en situaciones mucho más críticas en lugares como La Guaira y Morón que necesitan apoyo desesperadamente.',
        others_need_link_label: 'Dona de forma segura en DonarSeguro.com ↗',
        tierra_viva_preamble:
            'Tierra Viva ahora también puede recibir tu aporte en bolívares. Aún hay mucho por hacer. ¡Vamos a unir nuestras manos!',
        tierra_viva_toggle: 'Lo que hizo Tierra Viva en Puerto Cabello',
        tierra_viva_bullets: [
            'Tierra Viva identificó a cerca de 150 familias afectadas, 40 de ellas con necesidad de atención prioritaria.',
            'Se activaron grupos de voluntarios y un refugio en el Liceo Jesús Manuel Subero.',
            "El esfuerzo sumó a organizaciones aliadas como Cáritas, L'école Cuisine y grupos scouts de Carabobo.",
            'Se habilitó una plataforma para recibir donaciones y asegurar que el apoyo llegue a donde se necesita.',
        ],
        tierra_viva_instagram_label: 'Ver en Instagram ↗',
        tierra_viva_mispidi_label: 'Donar en bolívares vía Mispidi ↗',
        tierra_viva_unidos2give_label: 'Donar desde el exterior ↗',
        copy_button: 'Copiar',
        copied_button: '¡Copiado!',
        scan_to_pay: 'Escanea para pagar',
        no_channels: 'No hay canales activos configurados. Vuelve pronto.',
        budget_transparency_title: 'Transparencia de Presupuesto',
        budget_transparency_subtitle:
            'Aquí tienes una vista pública de nuestros ingresos y gastos mensuales para mantener una transparencia absoluta.',
        net: 'Neto',
        income: 'Ingresos',
        spent: 'Gastado',
        by_category: 'Por Categoría',
        last_3_months: 'Últimos 3 Meses',
        contact_title: 'Ponte en Contacto',
        contact_body:
            'Para consultas de consultoría, colaboraciones o preguntas directas, escríbeme a info@notakrista.com o agenda una llamada de 30 minutos en Cal.com.',
        fields: {
            account: 'Número de Cuenta',
            aba: 'Ruta ABA',
            swift: 'Código SWIFT',
            id_cedula: 'ID / Cédula',
            url: 'Enlace URL',
            address: 'Dirección de Donación',
        },
        goal_title: 'Progreso de Meta Mensual',
        goal_subtitle: 'Seguimiento de contribuciones frente a nuestros costos de servicios, servidores y manutención.',
        goal_needed: 'necesario para alcanzar la meta',
        goal_accomplished: 'completado',
        goal_surplus: 'superávit alcanzado',
        no_transactions: 'Aún no se han registrado transacciones públicas este mes.',
    },
};

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/-';

function CopyField({
    label,
    value,
    isUrl = false,
    copyLabel,
    copiedLabel,
}: {
    label: string;
    value: string;
    isUrl?: boolean;
    copyLabel: string;
    copiedLabel: string;
}) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        void navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="flex flex-col gap-1">
            <span className="text-mono text-[9px] uppercase tracking-wider text-[var(--muted)]">{label}</span>
            <div className="flex items-center gap-2 bg-[var(--surface-raised)] border border-[var(--border)] rounded-md px-3 py-1.5">
                {isUrl ? (
                    <a
                        href={value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-mono text-xs text-[var(--accent)] hover:underline break-all flex-1 focus-ring-signature rounded px-1"
                    >
                        {value} ↗
                    </a>
                ) : (
                    <span className="text-mono text-xs text-[var(--ink)] select-all break-all flex-1">{value}</span>
                )}
                <button
                    type="button"
                    onClick={handleCopy}
                    className={`text-mono text-[10px] px-2.5 py-1 rounded border transition-colors focus-ring-signature flex items-center gap-1 hover:bg-[var(--surface)] shrink-0 cursor-pointer ${
                        copied
                            ? 'text-[var(--accent)] border-[var(--accent)]'
                            : 'text-[var(--muted)] border-[var(--border)]'
                    }`}
                >
                    <span>{copied ? copiedLabel : copyLabel}</span>
                </button>
            </div>
        </div>
    );
}

function GlitchHeading({ text }: { text: string }) {
    const [display, setDisplay] = useState(text);
    const [glitching, setGlitching] = useState(false);
    const intervalRef = useRef<number | null>(null);
    const timeoutRef = useRef<number | null>(null);

    const cleanup = useCallback(() => {
        if (intervalRef.current !== null) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (timeoutRef.current !== null) {
            window.clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
    }, []);

    useEffect(() => {
        cleanup();
        setGlitching(false);
        setDisplay(text);
        return cleanup;
    }, [text, cleanup]);

    const trigger = () => {
        cleanup();
        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setGlitching(true);
            const half = Math.ceil(text.length / 2);
            setDisplay(
                text
                    .split('')
                    .map((ch, idx) =>
                        idx < half ? ch : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)],
                    )
                    .join(''),
            );
            timeoutRef.current = window.setTimeout(() => {
                setDisplay(text);
                setGlitching(false);
            }, 100);
            return;
        }

        setGlitching(true);
        let count = 2;
        const len = text.length;
        intervalRef.current = window.setInterval(() => {
            setDisplay(
                text
                    .split('')
                    .map((ch, idx) => {
                        if (idx < count || ch === ' ' || ch === '&') {
                            return ch;
                        }
                        return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
                    })
                    .join(''),
            );
            count += 2.2;
            if (count >= len) {
                setDisplay(text);
                setGlitching(false);
                cleanup();
            }
        }, 24);
    };

    return (
        <span onMouseEnter={trigger} className={`inline-block cursor-default ${glitching ? 'glitch-hack-active' : ''}`}>
            {display}
        </span>
    );
}

function formatMoney(value: number): string {
    return value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function Donations({ donationAccounts, snapshot, targetGoal }: Props) {
    const { language } = useBenchPreferences();
    const t = TRANSLATIONS[language];

    const effectiveGoal = targetGoal > 0 ? targetGoal : 350.0;
    const income = snapshot?.totals.income ?? 0;
    const spent = snapshot?.totals.spent ?? 0;
    const net = income - spent;
    const currency = snapshot?.display_currency ?? 'USD';
    const pct = effectiveGoal > 0 ? Math.min(100, (income / effectiveGoal) * 100) : 100;
    const remaining = Math.max(0, effectiveGoal - income);

    return (
        <>
            <Head title={`${t.title} | Jorge Thomas`} />

            <div className="w-full flex flex-col gap-10 md:gap-14">
                <div className="w-full border-b border-[var(--border)] pb-6">
                    <h1 className="text-headline text-[var(--ink)] flex items-baseline gap-2">
                        <GlitchHeading text={t.title} />
                    </h1>
                    <p className="text-body text-sm text-[var(--muted)] mt-2">{t.subtitle}</p>
                </div>

                <section className="w-full">
                    <div className="alert-box flex flex-col gap-3 bg-[var(--surface)] relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--accent)]" />
                        <div className="flex items-center gap-2">
                            <span className="text-lg">🤝</span>
                            <h2 className="text-title text-sm font-bold text-[var(--ink)]">{t.others_need_title}</h2>
                        </div>
                        <p className="text-body text-xs text-[var(--muted)] leading-relaxed">{t.others_need_body}</p>

                        <div className="mt-1 flex flex-col gap-1.5">
                            <p className="text-body text-xs text-[var(--ink)] leading-snug">
                                <span className="text-[var(--yellow)] font-bold mr-1.5" aria-hidden="true">
                                    ●
                                </span>
                                <span>{t.tierra_viva_preamble}</span>
                            </p>
                            <a
                                href="https://www.instagram.com/p/Da5SpUQjiKa/?igsh=MXRjandhMTg3MmR2cA=="
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-body text-xs font-semibold text-[var(--accent)] hover:underline focus-ring-signature rounded self-start"
                            >
                                {t.tierra_viva_instagram_label}
                            </a>
                            <details className="text-mono text-[11px] text-[var(--muted)] [&>summary]:cursor-pointer [&>summary]:list-none [&>summary]:hover:text-[var(--ink)] [&>summary]:rounded">
                                <summary className="select-none">{t.tierra_viva_toggle}</summary>
                                <ul className="mt-1.5 text-body text-[11px] text-[var(--muted)] leading-relaxed list-disc list-outside ml-4 space-y-0.5 marker:text-[var(--accent)]">
                                    {t.tierra_viva_bullets.map((bullet) => (
                                        <li key={bullet}>{bullet}</li>
                                    ))}
                                </ul>
                            </details>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 mt-1">
                            <a
                                href="https://www.mispidi.com/?id=tierravivavzla"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="button-cta bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--accent)] hover:border-[var(--accent)] focus-ring-signature font-bold text-xs"
                            >
                                {t.tierra_viva_mispidi_label}
                            </a>
                            <a
                                href="https://unidos2give.org/fundacion-tierra-viva/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="button-cta bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--accent)] hover:border-[var(--accent)] focus-ring-signature font-bold text-xs"
                            >
                                {t.tierra_viva_unidos2give_label}
                            </a>
                            <a
                                href="https://donarseguro.com/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="button-cta bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--accent)] hover:border-[var(--accent)] focus-ring-signature font-bold text-xs"
                            >
                                {t.others_need_link_label}
                            </a>
                        </div>
                    </div>
                </section>

                <section className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
                    <div className="lg:col-span-7">
                        <div className="card-bench flex flex-col justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] h-full">
                            <div className="flex flex-col gap-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                                    <div className="flex items-center gap-2.5">
                                        <span className="size-2.5 rounded-full bg-[var(--accent)] inline-block" />
                                        <h2 className="font-mono text-xs uppercase text-[var(--ink)] font-semibold tracking-wider">
                                            {t.appeal_title}
                                        </h2>
                                    </div>
                                    <span className="text-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                                        {t.appeal_badge}
                                    </span>
                                </div>
                                <p className="text-body text-sm leading-relaxed text-[var(--muted)]">{t.appeal_body}</p>
                            </div>
                            <a
                                href="https://rockery.notakrista.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-xs text-[var(--accent)] hover:underline focus-ring-signature rounded self-start"
                            >
                                {t.appeal_log_label}
                            </a>
                        </div>
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-4">
                        <div className="card-bench p-5 flex flex-col gap-2 bg-[var(--surface)]">
                            <div className="flex items-center gap-2 text-[var(--primary)]">
                                <span className="text-lg">🖥️</span>
                                <h3 className="text-title text-sm font-bold">{t.vps_title}</h3>
                            </div>
                            <p className="text-body text-xs text-[var(--muted)] leading-relaxed">{t.vps_body}</p>
                        </div>
                        <div className="card-bench p-5 flex flex-col gap-2 bg-[var(--surface)]">
                            <div className="flex items-center gap-2 text-[var(--primary)]">
                                <span className="text-lg">🥖</span>
                                <h3 className="text-title text-sm font-bold">{t.living_title}</h3>
                            </div>
                            <p className="text-body text-xs text-[var(--muted)] leading-relaxed">{t.living_body}</p>
                        </div>
                    </div>
                </section>

                <section className="w-full flex flex-col gap-6">
                    <div className="flex flex-col gap-2 border-b border-[var(--border)] pb-4">
                        <h2 className="text-headline text-lg font-bold text-[var(--ink)]">{t.active_channels_title}</h2>
                        <p className="text-mono text-[10px] text-[var(--muted)]">{t.active_channels_subtitle}</p>
                    </div>

                    {donationAccounts.length === 0 ? (
                        <p className="text-mono text-xs text-[var(--muted)]">{t.no_channels}</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {donationAccounts.map((account) => {
                                const hasStructuredField = Boolean(
                                    account.donation_account_number ||
                                    account.donation_aba ||
                                    account.donation_swift ||
                                    account.donation_id_cedula ||
                                    account.donation_url,
                                );

                                return (
                                    <div
                                        key={account.id}
                                        className="card-bench rounded-lg p-5 flex flex-col justify-between gap-4 bg-[var(--surface)]"
                                    >
                                        <div className="flex flex-col gap-4">
                                            <div className="flex justify-between items-center border-b border-[var(--border)] pb-3">
                                                <span className="text-mono text-xs font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-2">
                                                    <svg
                                                        className="size-5 shrink-0 fill-none stroke-current text-[var(--muted)]"
                                                        strokeWidth="2"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                                                        />
                                                    </svg>
                                                    {account.name}
                                                </span>
                                                <span className="badge-chip bg-[var(--surface-raised)] border border-[var(--border)] text-mono text-[10px] text-[var(--ink)] uppercase font-semibold">
                                                    {account.currency}
                                                </span>
                                            </div>

                                            {account.donation_instructions && (
                                                <p className="text-body text-xs text-[var(--muted)] leading-relaxed bg-[var(--surface-raised)] p-3 rounded-md border border-[var(--border)]">
                                                    {account.donation_instructions}
                                                </p>
                                            )}

                                            {account.donation_qr_image && (
                                                <div className="flex flex-col items-center gap-2 border-b border-[var(--border)] pb-4">
                                                    <img
                                                        src={`/${account.donation_qr_image}`}
                                                        alt={`${account.name} QR`}
                                                        className="size-40 rounded-md border border-[var(--border)] bg-white p-1.5 shrink-0"
                                                        loading="lazy"
                                                    />
                                                    <span className="text-mono text-[9px] uppercase text-[var(--muted)] tracking-wider font-semibold">
                                                        {t.scan_to_pay}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-3">
                                            {account.donation_account_number && (
                                                <CopyField
                                                    label={t.fields.account}
                                                    value={account.donation_account_number}
                                                    copyLabel={t.copy_button}
                                                    copiedLabel={t.copied_button}
                                                />
                                            )}
                                            {account.donation_aba && (
                                                <CopyField
                                                    label={t.fields.aba}
                                                    value={account.donation_aba}
                                                    copyLabel={t.copy_button}
                                                    copiedLabel={t.copied_button}
                                                />
                                            )}
                                            {account.donation_swift && (
                                                <CopyField
                                                    label={t.fields.swift}
                                                    value={account.donation_swift}
                                                    copyLabel={t.copy_button}
                                                    copiedLabel={t.copied_button}
                                                />
                                            )}
                                            {account.donation_id_cedula && (
                                                <CopyField
                                                    label={t.fields.id_cedula}
                                                    value={account.donation_id_cedula}
                                                    copyLabel={t.copy_button}
                                                    copiedLabel={t.copied_button}
                                                />
                                            )}
                                            {account.donation_url && (
                                                <CopyField
                                                    label={t.fields.url}
                                                    value={account.donation_url}
                                                    isUrl
                                                    copyLabel={t.copy_button}
                                                    copiedLabel={t.copied_button}
                                                />
                                            )}
                                            {account.donation_address && !hasStructuredField && (
                                                <CopyField
                                                    label={t.fields.address}
                                                    value={account.donation_address}
                                                    copyLabel={t.copy_button}
                                                    copiedLabel={t.copied_button}
                                                />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                <section className="w-full border-t border-[var(--border)] pt-10 flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <h2 className="text-headline text-base font-bold text-[var(--ink)]">
                            {t.budget_transparency_title}
                        </h2>
                        <p className="text-body text-xs text-[var(--muted)] leading-relaxed">
                            {t.budget_transparency_subtitle}
                        </p>
                    </div>

                    <div className="card-bench flex flex-col gap-4 p-5 bg-[var(--surface)]">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                            <div className="flex flex-col">
                                <span className="text-title text-sm font-bold text-[var(--ink)]">{t.goal_title}</span>
                                <span className="text-body text-xs text-[var(--muted)]">{t.goal_subtitle}</span>
                            </div>
                            <div className="font-mono text-xs text-right">
                                {income >= effectiveGoal ? (
                                    <span className="text-[var(--accent)] font-semibold">{t.goal_surplus}</span>
                                ) : (
                                    <span className="text-[var(--ink)]">
                                        <strong className="text-sm font-bold">
                                            {formatMoney(remaining)} {currency}
                                        </strong>{' '}
                                        <span>{t.goal_needed}</span>
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="w-full bg-[var(--surface-raised)] border border-[var(--border)] rounded-full h-3.5 overflow-hidden p-[2px]">
                            <div
                                className="bg-[var(--accent)] h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%` }}
                            />
                        </div>

                        <div className="flex justify-between items-center font-mono text-[10px] text-[var(--muted)]">
                            <span>0%</span>
                            <span className="text-[var(--ink)] font-semibold">
                                {formatMoney(income)} {currency} {t.goal_accomplished} ({Math.round(pct)}%)
                            </span>
                            <span>
                                Goal: {formatMoney(effectiveGoal)} {currency}
                            </span>
                        </div>
                    </div>

                    {!snapshot || (income === 0 && spent === 0) ? (
                        <p className="text-mono text-xs text-[var(--muted)] italic p-4 border border-[var(--border)] border-dashed rounded-lg text-center">
                            {t.no_transactions}
                        </p>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="card-bench flex flex-col gap-1.5 rounded-lg bg-[var(--surface)] p-5">
                                    <span className="text-mono text-[10px] uppercase font-bold text-[var(--muted)]">
                                        {t.net}
                                    </span>
                                    <span
                                        className={`font-mono text-2xl font-bold ${
                                            net > 0
                                                ? 'text-[var(--accent)]'
                                                : net < 0
                                                  ? 'text-[var(--red)]'
                                                  : 'text-[var(--ink)]'
                                        }`}
                                    >
                                        {formatMoney(net)} {currency}
                                    </span>
                                </div>
                                <div className="card-bench flex flex-col gap-1.5 rounded-lg bg-[var(--surface)] p-5">
                                    <span className="text-mono text-[10px] uppercase font-bold text-[var(--muted)]">
                                        {t.income}
                                    </span>
                                    <span className="font-mono text-2xl font-bold text-[var(--ink)]">
                                        {formatMoney(income)} {currency}
                                    </span>
                                </div>
                                <div className="card-bench flex flex-col gap-1.5 rounded-lg bg-[var(--surface)] p-5">
                                    <span className="text-mono text-[10px] uppercase font-bold text-[var(--muted)]">
                                        {t.spent}
                                    </span>
                                    <span className="font-mono text-2xl font-bold text-[var(--ink)]">
                                        {formatMoney(spent)} {currency}
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {snapshot.categories.length > 0 && (
                                    <div className="card-bench flex flex-col gap-3 p-5 bg-[var(--surface)]">
                                        <h3 className="text-mono text-[10px] uppercase tracking-wider text-[var(--primary)] font-bold">
                                            {t.by_category}
                                        </h3>
                                        <div className="flex flex-col divide-y divide-[var(--border)]">
                                            {snapshot.categories.map((cat) => (
                                                <div
                                                    key={cat.slug}
                                                    className="grid grid-cols-12 items-center gap-2 py-2 font-mono text-xs"
                                                >
                                                    <span className="col-span-6 text-[var(--ink)]">
                                                        <span>{cat.icon ?? '🏷️'}</span> {cat.name}
                                                    </span>
                                                    <span className="col-span-6 text-right font-semibold text-[var(--ink)]">
                                                        {formatMoney(cat.spent)} {currency}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="card-bench flex flex-col gap-3 p-5 bg-[var(--surface)]">
                                    <h3 className="text-mono text-[10px] uppercase tracking-wider text-[var(--primary)] font-bold">
                                        {t.last_3_months}
                                    </h3>
                                    <div className="flex flex-col gap-2 font-mono text-xs">
                                        {snapshot.previous_months.map((prev) => (
                                            <div
                                                key={prev.year_month}
                                                className="grid grid-cols-12 gap-2 border-b border-[var(--border)] last:border-0 pb-1.5 last:pb-0"
                                            >
                                                <span className="col-span-4 text-[var(--muted)]">{prev.label}</span>
                                                <span className="col-span-4 text-[var(--ink)] text-right md:text-left">
                                                    <span className="text-[var(--muted)] font-normal">{t.income}</span>:{' '}
                                                    {formatMoney(prev.income)} {currency}
                                                </span>
                                                <span className="col-span-4 text-[var(--ink)] text-right">
                                                    <span className="text-[var(--muted)] font-normal">{t.spent}</span>:{' '}
                                                    {formatMoney(prev.spent)} {currency}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </section>

                <section className="w-full border-t border-[var(--border)] pt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="card-bench p-5 flex flex-col justify-between gap-4 bg-[var(--surface)]">
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 text-[var(--primary)]">
                                <span className="text-lg">📖</span>
                                <h2 className="text-title text-sm font-bold text-[var(--ink)]">{t.blog_title}</h2>
                            </div>
                            <p className="text-body text-xs text-[var(--muted)] leading-relaxed">{t.blog_body}</p>
                        </div>
                        <a
                            href="https://rockery.notakrista.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-xs text-[var(--accent)] hover:underline mt-1 focus-ring-signature rounded self-start"
                        >
                            rockery.notakrista.com ↗
                        </a>
                    </div>

                    <div className="card-bench p-5 flex flex-col gap-2 bg-[var(--surface)]">
                        <div className="flex items-center gap-2 text-[var(--primary)]">
                            <span className="text-lg">🎁</span>
                            <h2 className="text-title text-sm font-bold text-[var(--ink)]">{t.gratitude_title}</h2>
                        </div>
                        <p className="text-body text-xs text-[var(--muted)] leading-relaxed">{t.gratitude_body}</p>
                    </div>

                    <div className="card-bench p-5 flex flex-col justify-between gap-4 bg-[var(--surface)]">
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 text-[var(--primary)]">
                                <span className="text-lg">✉️</span>
                                <h2 className="text-title text-sm font-bold text-[var(--ink)]">{t.contact_title}</h2>
                            </div>
                            <p className="text-body text-xs text-[var(--muted)] leading-relaxed">{t.contact_body}</p>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1">
                            <a
                                href="mailto:info@notakrista.com"
                                className="badge-chip bg-[var(--surface-raised)] hover:bg-[var(--surface)] border border-[var(--border)] text-mono text-[9px] text-[var(--accent)] transition-all focus-ring-signature"
                            >
                                Email
                            </a>
                            <a
                                href="https://cal.com/akrista/30min"
                                target="_blank"
                                rel="noreferrer"
                                className="badge-chip bg-[var(--surface-raised)] hover:bg-[var(--surface)] border border-[var(--border)] text-mono text-[9px] text-[var(--accent)] transition-all focus-ring-signature"
                            >
                                Cal.com ↗
                            </a>
                            <a
                                href="https://wa.me/584142034875"
                                target="_blank"
                                rel="noreferrer"
                                className="badge-chip bg-[var(--surface-raised)] hover:bg-[var(--surface)] border border-[var(--border)] text-mono text-[9px] text-[var(--accent)] transition-all focus-ring-signature"
                            >
                                WhatsApp
                            </a>
                            <a
                                href="https://t.me/Akrista"
                                target="_blank"
                                rel="noreferrer"
                                className="badge-chip bg-[var(--surface-raised)] hover:bg-[var(--surface)] border border-[var(--border)] text-mono text-[9px] text-[var(--accent)] transition-all focus-ring-signature"
                            >
                                Telegram
                            </a>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

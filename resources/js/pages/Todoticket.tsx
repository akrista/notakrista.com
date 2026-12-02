import { Head } from '@inertiajs/react';
import { useMemo, useState } from 'react';

import { useBenchPreferences } from '../layouts/GuestLayout';

interface Statement {
    retiroOptimo: number;
    comision: number;
    restante: number;
}

function calculateStatement(total: number | null): Statement {
    if (total === null || !Number.isFinite(total) || total <= 0) {
        return { retiroOptimo: 0, comision: 0, restante: 0 };
    }

    let retiroOptimo = Math.floor((total / 1.006) * 100) / 100;

    for (let i = 0; i < 10; i++) {
        const comision = Math.round(retiroOptimo * 0.006 * 100) / 100;
        let restante = Math.round((total - (comision + retiroOptimo)) * 100) / 100;

        if (restante <= 0 || Math.abs(restante) < 0.001 || Object.is(restante, -0)) {
            restante = 0;
            break;
        }

        const nuevo = retiroOptimo + restante;
        let nuevoRedondeado = Math.floor(nuevo * 100) / 100;
        if (nuevoRedondeado <= retiroOptimo && restante > 0) {
            nuevoRedondeado = Math.ceil(nuevo * 100) / 100;
        }
        retiroOptimo = nuevoRedondeado;
    }

    let comision = Math.round(retiroOptimo * 0.006 * 100) / 100;
    let restante = Math.round((total - (comision + retiroOptimo)) * 100) / 100;

    if (Math.round((retiroOptimo + comision) * 100) / 100 > Math.round(total * 100) / 100) {
        retiroOptimo = Math.round((retiroOptimo - 0.01) * 100) / 100;
        comision = Math.round(retiroOptimo * 0.006 * 100) / 100;
        restante = Math.round((total - (comision + retiroOptimo)) * 100) / 100;
    }

    if (restante <= 0 || Math.abs(restante) < 0.001 || Object.is(restante, -0)) {
        restante = 0;
    }

    return {
        retiroOptimo: Object.is(retiroOptimo, -0) ? 0 : retiroOptimo,
        comision: Object.is(comision, -0) ? 0 : comision,
        restante,
    };
}

function parseLocalizedAmount(raw: string): number | null {
    const cleaned = raw.trim().replace(/[^\d.,]/g, '');
    if (!cleaned) {
        return null;
    }

    let normalized = cleaned;
    const dots = (normalized.match(/\./g) ?? []).length;
    const commas = (normalized.match(/,/g) ?? []).length;

    if (dots > 1 && normalized.includes(',')) {
        normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else if (commas > 1 && normalized.includes('.')) {
        normalized = normalized.replace(/,/g, '');
    } else if (normalized.includes(',') && !normalized.includes('.')) {
        normalized = normalized.replace(',', '.');
    }

    const parsed = Number.parseFloat(normalized);
    return Number.isNaN(parsed) || parsed < 0 ? null : parsed;
}

export default function Todoticket() {
    const { language } = useBenchPreferences();
    const [rawInput, setRawInput] = useState('');

    const total = useMemo(() => parseLocalizedAmount(rawInput), [rawInput]);
    const statement = useMemo(() => calculateStatement(total), [total]);

    const formatCurrency = (value: number) =>
        new Intl.NumberFormat(language === 'es' ? 'es-VE' : 'en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(value === 0 ? 0 : value);

    return (
        <>
            <Head title="Todoticket Calculator | Jorge Thomas" />

            <div className="w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                    <div className="col-span-1 lg:col-span-12 order-1 flex flex-col gap-2">
                        <h1 className="text-headline text-[var(--ink)]">
                            {language === 'es'
                                ? 'Calculadora Todoticket: Optimizador de Vales'
                                : 'Todoticket Calculator: Local Voucher Optimizer'}
                        </h1>
                        <p className="text-body text-sm text-[var(--muted)]">
                            {language === 'es'
                                ? 'Optimiza retiros y comisiones de tickets alimenticios locales automáticamente.'
                                : 'Optimize local food voucher withdrawals and commissions automatically.'}
                        </p>
                    </div>

                    <div className="col-span-1 lg:col-span-7 order-2 card-bench flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <label htmlFor="total" className="text-label text-[var(--ink)]">
                                {language === 'es' ? 'Total Disponible' : 'Total Available'}
                            </label>
                            <div className="relative w-full">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)] font-mono text-lg select-none">
                                    Bs.
                                </span>
                                <input
                                    id="total"
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0,00"
                                    value={rawInput}
                                    onChange={(e) => setRawInput(e.target.value)}
                                    className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md py-3 pl-12 pr-4 text-lg text-[var(--ink)] focus-ring-signature focus:border-[var(--primary)] font-mono transition-theme"
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-2">
                            {[100, 500, 1000, 5000].map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setRawInput(String(preset))}
                                    className="font-mono text-xs border border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--surface-raised)] rounded px-3 py-1.5 transition-all text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer focus-ring-signature"
                                >
                                    +Bs. {preset}
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={() => setRawInput('')}
                                className="font-mono text-xs border border-[var(--border)] hover:border-[var(--red)] hover:bg-[var(--red)]/10 rounded px-3 py-1.5 transition-all text-[var(--muted)] hover:text-[var(--red)] cursor-pointer focus-ring-signature"
                            >
                                {language === 'es' ? 'Limpiar' : 'Clear'}
                            </button>
                        </div>
                    </div>

                    <div className="col-span-1 lg:col-span-5 lg:row-span-2 order-3 flex flex-col gap-6">
                        {total === null || total <= 0 ? (
                            <div className="card-bench flex flex-col items-center justify-center py-20 text-center text-mono text-sm text-[var(--muted)]">
                                <p className="mb-2 font-bold text-[var(--primary)]">&gt; AWAITING INPUT_</p>
                                <p className="text-xs max-w-xs">
                                    {language === 'es'
                                        ? 'Ingrese el saldo disponible en el panel de control para obtener el estado.'
                                        : 'Enter an available balance in the control deck to fetch statement.'}
                                </p>
                            </div>
                        ) : (
                            <div className="card-bench p-6">
                                <div className="border-b border-dashed border-[var(--border)] pb-3 mb-4 flex justify-between items-center text-xs text-[var(--muted)]">
                                    <span className="font-bold uppercase tracking-wider text-label">
                                        {language === 'es' ? 'Estado de Cuenta' : 'Account Statement'}
                                    </span>
                                    <span className="font-mono">nk-tty0</span>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <div className="flex justify-between items-center py-2 border-b border-[var(--border)]">
                                        <span className="text-[var(--muted)] uppercase tracking-wider text-xs">
                                            {language === 'es' ? 'Balance Total' : 'Total Balance'}
                                        </span>
                                        <span className="text-[var(--ink)] font-bold text-base font-mono">
                                            Bs. {formatCurrency(total)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-[var(--border)]">
                                        <span className="text-[var(--muted)] uppercase tracking-wider text-xs">
                                            {language === 'es' ? 'Comisión (0.6%)' : 'Commission (0.6%)'}
                                        </span>
                                        <span className="text-[var(--red)] font-semibold font-mono">
                                            - Bs. {formatCurrency(statement.comision)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center py-3 bg-[var(--surface-raised)] px-3 rounded-md border-y border-[var(--border)] transition-theme">
                                        <span className="text-[var(--ink)] font-bold uppercase tracking-wider text-xs">
                                            {language === 'es' ? 'Retiro Óptimo' : 'Optimal Withdrawal'}
                                        </span>
                                        <span className="text-[var(--accent)] font-bold text-lg font-mono">
                                            Bs. {formatCurrency(statement.retiroOptimo)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center py-2">
                                        <span className="text-[var(--muted)] uppercase tracking-wider text-xs">
                                            {language === 'es' ? 'Restante' : 'Remaining'}
                                        </span>
                                        <span
                                            className={`font-bold font-mono ${
                                                statement.restante > 0
                                                    ? 'text-[var(--blue)]'
                                                    : 'text-[var(--muted)]'
                                            }`}
                                        >
                                            Bs. {formatCurrency(statement.restante)}
                                        </span>
                                    </div>
                                </div>

                                {statement.restante > 0 && (
                                    <div className="mt-6">
                                        <div className="border border-[var(--yellow)] text-[var(--yellow)] px-3 py-2 rounded-md flex items-center gap-2 bg-[var(--yellow)]/5 text-xs">
                                            <span className="font-bold">⚠</span>
                                            <span>
                                                {language === 'es'
                                                    ? 'Límite óptimo alcanzado. Quedará saldo restante.'
                                                    : 'Optimized limit hit. Small remainder will be left.'}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="col-span-1 lg:col-span-7 order-4 bg-[var(--surface)] border border-[var(--border)] rounded-lg p-6 transition-theme flex flex-col gap-4">
                        <div>
                            <h2 className="font-semibold text-xs text-[var(--ink)] mb-3 uppercase tracking-wide text-label">
                                {language === 'es' ? 'Especificaciones' : 'Specifications'}
                            </h2>
                            <ul className="text-xs text-[var(--muted)] space-y-2 list-disc list-inside">
                                <li>
                                    {language === 'es'
                                        ? 'Cruza tu balance total frente a la comisión del 0.6% de la tarjeta.'
                                        : 'Cruises your total balance against the 0.6% card commission.'}
                                </li>
                                <li>
                                    {language === 'es'
                                        ? 'Ejecuta un algoritmo de iteración para minimizar el saldo restante en cuenta.'
                                        : 'Runs standard iteration algorithm to minimize leftover pocket balances.'}
                                </li>
                                <li>
                                    {language === 'es'
                                        ? 'Asegura el mayor retiro posible sin exceder los fondos disponibles.'
                                        : 'Ensures maximum possible cash-out without exceeding available funds.'}
                                </li>
                            </ul>
                        </div>

                        <div className="border-t border-[var(--border)] pt-4">
                            <h3 className="font-semibold text-[10px] text-[var(--ink)] mb-2 uppercase tracking-wider text-label">
                                {language === 'es' ? '💡 Consejo de Ajuste Decimal' : '💡 Decimal Adjustment Tip'}
                            </h3>
                            <p className="text-xs text-[var(--muted)] leading-relaxed">
                                {language === 'es'
                                    ? 'Dado que los cálculos del 0.6% generan fracciones infinitas y la plataforma solo acepta exactamente 2 decimales, es normal ver saldos restantes de Bs. 0.01 o Bs. 0.02. Si esto ocurre, intenta sumar manualmente Bs. 0.01 o más al Retiro Óptimo en el portal de Todoticket.'
                                    : 'Since 0.6% calculations generate infinite fractions, and the platform only accepts exactly 2 decimal values, minor remaining balances (Bs. 0.01 or Bs. 0.02) are normal. If a tiny remainder is left, try manually adding Bs. 0.01 or more to your Optimal Withdrawal in the Todoticket portal.'}
                            </p>
                        </div>
                    </div>

                    <div className="col-span-1 lg:col-span-12 order-5 text-xs text-[var(--muted)] flex flex-col gap-4 border-t border-[var(--border)] pt-6">
                        <p className="text-[10px] leading-relaxed italic">
                            {language === 'es' ? (
                                <>
                                    * Esta calculadora es una herramienta independiente y no está afiliada, autorizada
                                    ni respaldada por Todoticket Venezuela. Se creó para ayudar a los trabajadores con
                                    su flujo de cobro quincenal al ingresar al{' '}
                                    <a
                                        href="https://mi.todoticketve.com/login"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[var(--primary)] hover:underline"
                                    >
                                        Portal Todoticket (mi.todoticketve.com)
                                    </a>
                                    .
                                </>
                            ) : (
                                <>
                                    * This calculator is an independent utility and is not affiliated with, authorized,
                                    or endorsed by Todoticket Venezuela. It is created to assist workers with their
                                    biweekly pay-out workflow when logging into the{' '}
                                    <a
                                        href="https://mi.todoticketve.com/login"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[var(--primary)] hover:underline"
                                    >
                                        Todoticket Portal (mi.todoticketve.com)
                                    </a>
                                    .
                                </>
                            )}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

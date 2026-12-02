import { Head } from '@inertiajs/react';
import { useState } from 'react';

import { useBenchPreferences } from '../layouts/GuestLayout';

export interface CategoryDto {
    id: string;
    slug: string;
    name: string;
    name_es: string;
    icon: string | null;
    color_token: string | null;
    position: number;
}

export interface ItemDto {
    id: string;
    slug: string;
    name: string;
    name_es: string;
    desc: string;
    desc_es: string;
    type: string;
    type_es: string;
    rarity: string;
    category: CategoryDto | null;
    loadout: string | null;
    equipment_slot: string | null;
    icon: string | null;
    image_url: string | null;
    stats: string[];
    position: number;
}

interface CharacterProps {
    items: Record<string, ItemDto>;
    initialSlot: string | null;
}

type BuildMode = 'ranked' | 'casual';
type SlotId = 'head' | 'chest' | 'main_hand' | 'off_hand' | 'acc_1' | 'acc_2';

interface SlotCell {
    slot: SlotId;
    rankedIcon: string;
    casualIcon: string;
    labelEn: string;
    labelEs: string;
}

const GRID_ROWS: [SlotCell, SlotCell][] = [
    [
        { slot: 'head', rankedIcon: '🛡️', casualIcon: '🎧', labelEn: 'HEAD', labelEs: 'CABEZA' },
        { slot: 'chest', rankedIcon: '📦', casualIcon: '👕', labelEn: 'ARMOR', labelEs: 'PECHO' },
    ],
    [
        { slot: 'main_hand', rankedIcon: '⚔️', casualIcon: '⌨️', labelEn: 'WEAPON', labelEs: 'ARMA' },
        { slot: 'off_hand', rankedIcon: '🔮', casualIcon: '🖱️', labelEn: 'SHIELD', labelEs: 'ESCUDO' },
    ],
    [
        { slot: 'acc_1', rankedIcon: '💍', casualIcon: '📖', labelEn: 'RING 1', labelEs: 'ANILLO 1' },
        { slot: 'acc_2', rankedIcon: '💍', casualIcon: '☕', labelEn: 'RING 2', labelEs: 'ANILLO 2' },
    ],
];

export function rarityBadgeClasses(rarity: string | undefined | null): string {
    switch ((rarity ?? '').toLowerCase()) {
        case 'rare':
            return 'text-[var(--blue)] border-[var(--blue)] bg-[color-mix(in_oklch,var(--blue)_15%,transparent)]';
        case 'epic':
            return 'text-[var(--accent)] border-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_15%,transparent)]';
        case 'legendary':
            return 'text-[var(--yellow)] border-[var(--yellow)] bg-[color-mix(in_oklch,var(--yellow)_15%,transparent)]';
        default:
            return 'text-[var(--muted)] border-[var(--border)] bg-[var(--surface-raised)]';
    }
}

export default function Character({ items, initialSlot }: CharacterProps) {
    const { language } = useBenchPreferences();
    const initialBuild: BuildMode = initialSlot?.startsWith('casual_') ? 'casual' : 'ranked';
    const [activeBuild, setActiveBuild] = useState<BuildMode>(initialBuild);
    const [selectedSlot, setSelectedSlot] = useState<string>(initialSlot ?? 'ranked_main_hand');

    const changeBuild = (build: BuildMode) => {
        setActiveBuild(build);
        const preferred = `${build}_main_hand`;
        if (items[preferred]) {
            setSelectedSlot(preferred);
            return;
        }
        const firstForBuild = Object.keys(items).find((key) => key.startsWith(`${build}_`));
        setSelectedSlot(firstForBuild ?? preferred);
    };

    const selectedItem: ItemDto | null = items[selectedSlot] ?? null;
    const pageTitle =
        language === 'es'
            ? 'Hoja de Personaje: Equipamiento y Stack Activo'
            : 'Character Sheet: Equipment & Active Stack';

    return (
        <>
            <Head title={language === 'es' ? 'Personaje' : 'Character'} />

            <div className="flex w-full flex-col gap-6">
                <div className="w-full border-b border-[var(--border)] pb-4">
                    <h1 className="text-headline text-[var(--ink)]">{pageTitle}</h1>
                </div>

                <div className="flex w-full flex-col items-start gap-12 lg:flex-row lg:gap-16">
                    {/* LEFT COLUMN: Gear Silhouette and Switcher */}
                    <section className="flex w-full flex-col gap-6 lg:w-6/12">
                        <div className="card-bench flex flex-col gap-6 rounded-lg border border-[var(--border)] p-6">
                            <div className="flex flex-col items-start justify-between gap-4 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
                                <div className="flex flex-col">
                                    <span className="text-label text-[var(--muted)]">
                                        {language === 'es' ? 'Equipamiento Activo' : 'Active Equipment'}
                                    </span>
                                    <h2 className="text-title text-[var(--ink)]">
                                        {language === 'es' ? 'Configuración de Build' : 'Build Configuration'}
                                    </h2>
                                </div>

                                <div className="segmented-control shrink-0" role="group" aria-label="Loadout select">
                                    <button
                                        type="button"
                                        onClick={() => changeBuild('ranked')}
                                        className={`segmented-pill focus-ring-signature px-3 py-1 font-mono text-[10px] uppercase ${
                                            activeBuild === 'ranked' ? 'active' : ''
                                        }`}
                                    >
                                        {language === 'es' ? 'Ranked (Profesional)' : 'Ranked (Professional)'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => changeBuild('casual')}
                                        className={`segmented-pill focus-ring-signature px-3 py-1 font-mono text-[10px] uppercase ${
                                            activeBuild === 'casual' ? 'active' : ''
                                        }`}
                                    >
                                        {language === 'es' ? 'Casual (Personal)' : 'Casual (Personal)'}
                                    </button>
                                </div>
                            </div>

                            <div className="flex min-h-[320px] items-center justify-center py-4">
                                <div className="relative grid aspect-[3/4] w-full max-w-[280px] grid-cols-3 grid-rows-3 gap-3 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2">
                                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-5 select-none">
                                        <span className="text-mono text-xl font-bold tracking-widest text-[var(--ink)]">
                                            {activeBuild.toUpperCase()}
                                        </span>
                                    </div>

                                    {GRID_ROWS.map(([left, right], rowIndex) => {
                                        const renderCell = (cell: SlotCell) => {
                                            const compositeKey = `${activeBuild}_${cell.slot}`;
                                            const equipped = items[compositeKey];
                                            const isSelected = selectedSlot === compositeKey;
                                            const icon =
                                                equipped?.icon ||
                                                (activeBuild === 'ranked' ? cell.rankedIcon : cell.casualIcon);

                                            return (
                                                <button
                                                    key={cell.slot}
                                                    type="button"
                                                    onClick={() => setSelectedSlot(compositeKey)}
                                                    className={`focus-ring-signature relative z-10 flex flex-col items-center justify-center rounded-md border bg-[var(--surface)] p-1.5 transition-all ${
                                                        isSelected
                                                            ? 'border-[var(--primary)] text-[var(--primary)] ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--bg)]'
                                                            : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                                                    }`}
                                                >
                                                    <span className="text-lg">{icon}</span>
                                                    <span className="text-mono mt-1 text-[8px]">
                                                        {language === 'es' ? cell.labelEs : cell.labelEn}
                                                    </span>
                                                </button>
                                            );
                                        };

                                        return (
                                            <div key={rowIndex} className="contents">
                                                {renderCell(left)}
                                                <div />
                                                {renderCell(right)}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* RIGHT COLUMN: Item Inspection */}
                    <section className="flex w-full flex-col gap-6 lg:w-6/12">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-title text-[var(--ink)]">
                                {language === 'es' ? 'Panel de Inspección' : 'Inspection Panel'}
                            </h2>
                            <p className="text-mono text-[10px] text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Atributos y descripción del objeto seleccionado.'
                                    : 'Stats and effects description of the selected gear.'}
                            </p>
                        </div>

                        <div className="card-bench flex w-full flex-col gap-6 rounded-lg border border-[var(--border)] p-6">
                            {selectedItem ? (
                                <>
                                    <div className="flex flex-col gap-1 border-b border-[var(--border)] pb-4">
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="text-lg font-bold text-[var(--ink)]">
                                                {language === 'es' ? selectedItem.name_es : selectedItem.name}
                                            </h3>
                                            {selectedItem.rarity && (
                                                <span
                                                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] uppercase ${rarityBadgeClasses(
                                                        selectedItem.rarity,
                                                    )}`}
                                                >
                                                    {selectedItem.rarity}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-mono text-[10px] text-[var(--muted)]">
                                            {language === 'es' ? selectedItem.type_es : selectedItem.type}
                                        </span>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <span className="text-mono text-[9px] uppercase text-[var(--muted)]">
                                            {language === 'es' ? 'Lore del Objeto' : 'Item Lore'}
                                        </span>
                                        <p className="text-body text-xs italic text-[var(--ink)]">
                                            {language === 'es' ? selectedItem.desc_es : selectedItem.desc}
                                        </p>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <span className="text-mono text-[9px] uppercase text-[var(--muted)]">
                                            {language === 'es' ? 'Efectos Activos' : 'Active Effects'}
                                        </span>
                                        {selectedItem.stats.length > 0 ? (
                                            <ul className="flex flex-col gap-1">
                                                {selectedItem.stats.map((stat) => (
                                                    <li
                                                        key={stat}
                                                        className="text-mono flex items-center gap-2 text-xs text-[var(--primary)]"
                                                    >
                                                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)]" />
                                                        <span>{stat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <span className="text-mono text-xs text-[var(--muted)]">—</span>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 text-center text-[var(--muted)]">
                                    <span className="font-mono text-xs uppercase tracking-wider">
                                        {selectedSlot.replace('_', ' · ')}
                                    </span>
                                    <p className="text-mono text-xs">
                                        {language === 'es'
                                            ? 'Ranura vacía — sin objeto equipado actualmente.'
                                            : 'Empty slot — no gear currently equipped in this slot.'}
                                    </p>
                                </div>
                            )}

                            <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-4">
                                <span className="text-mono text-[9px] uppercase text-[var(--muted)]">
                                    {language === 'es' ? 'Modificadores Globales' : 'Global Modifiers'}
                                </span>
                                <div className="flex flex-wrap gap-2">
                                    <div className="badge-chip flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface-raised)]">
                                        <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                                        <span className="text-mono text-[9px]">
                                            {language === 'es'
                                                ? 'Ingeniero Full Stack (+50% Políglota)'
                                                : 'Full Stack Engineer (+50% Polyglot)'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

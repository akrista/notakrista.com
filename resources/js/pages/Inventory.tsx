import { Head } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

import { useBenchPreferences } from '../layouts/GuestLayout';
import { type ItemDto, rarityBadgeClasses } from './Character';

interface MtgCardDto {
    id: string;
    name: string | null;
    set: string;
    number: string;
    quantity: number;
    mana_cost: string | null;
    mana_cost_html: string | null;
    mana_pips: string[];
    type_line: string | null;
    rarity: string | null;
    price: string | null;
    image_url: string | null;
    is_sold: boolean;
}

interface YugiohCardDto {
    id: string;
    name: string | null;
    setcode: string;
    quantity: number;
    type: string | null;
    frame_type: string | null;
    rarity: string | null;
    price: string | null;
    card_price: string | null;
    image_url: string | null;
    ygoprodeck_id: number | null;
    is_sold: boolean;
}

interface RivenStatsDto {
    name?: string | null;
    rerolls?: number;
    mastery_req?: number;
    attributes?: unknown[];
}

interface WarframeUserItemDto {
    id: number;
    item_type: string;
    category: string;
    xp: number;
    level: number;
    formas: number;
    refinement: string | null;
    fusion_rank: number | null;
    max_fusion_rank: number | null;
    riven_stats: RivenStatsDto | null;
    item_count: number;
    name: string;
    description: string | null;
    image_url: string | null;
    relic_era: string | null;
}

interface WarframeAccountDto {
    id: number;
    account_name: string;
    active_avatar: string | null;
    mastery_rank: number;
    credits: number;
    platinum: number;
    void_traces: number;
    endo: number;
    total_warframes: number;
    total_weapons: number;
    total_mods: number;
    total_relics: number;
    boosters: unknown[];
    last_imported_at: string | null;
    last_imported_human: string | null;
    last_imported_human_es: string | null;
    items: WarframeUserItemDto[];
}

interface InventoryProps {
    items: Record<string, ItemDto>;
    initialItemId: string | null;
    mtgCards: MtgCardDto[];
    yugiohCards: YugiohCardDto[];
    warframeData: WarframeAccountDto | null;
}

type InventoryTab = 'items' | 'yugioh' | 'mtg' | 'warframe';
type YgoCategoryFilter = 'all' | 'monster' | 'spell' | 'trap' | 'extra';
type YgoStatusFilter = 'all' | 'available' | 'sold';
type YgoSort =
    | 'name_asc'
    | 'name_desc'
    | 'price_desc'
    | 'price_asc'
    | 'quantity_desc'
    | 'setcode'
    | 'rarity';
type WfCategoryFilter = 'all' | 'warframes' | 'weapons' | 'mods' | 'relics';

function rarityBarClass(rarity: string | undefined | null): string {
    switch ((rarity ?? '').toLowerCase()) {
        case 'rare':
            return 'bg-[var(--blue)]';
        case 'epic':
            return 'bg-[var(--accent)]';
        case 'legendary':
            return 'bg-[var(--yellow)]';
        default:
            return 'bg-[var(--muted)]';
    }
}

function manaPipStyle(symbol: string): { backgroundColor: string; color: string } {
    switch (symbol.toUpperCase()) {
        case 'W':
            return { backgroundColor: '#fffcd5', color: '#4a3c10' };
        case 'U':
            return { backgroundColor: '#c1d7e9', color: '#0d2c54' };
        case 'B':
            return { backgroundColor: '#2b252c', color: '#fbfbfb' };
        case 'R':
            return { backgroundColor: '#f8cbd4', color: '#5c0f18' };
        case 'G':
            return { backgroundColor: '#cae8d5', color: '#10381f' };
        default:
            return { backgroundColor: '#d3d3d3', color: '#333333' };
    }
}

function parsePrice(value: string | null | undefined): number {
    if (!value) {
        return 0;
    }
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

export default function Inventory({
    items,
    initialItemId,
    mtgCards,
    yugiohCards,
    warframeData,
}: InventoryProps) {
    const { language } = useBenchPreferences();

    const itemEntries = useMemo(() => Object.entries(items), [items]);
    const [activeTab, setActiveTab] = useState<InventoryTab>('items');
    const [selectedItemSlug, setSelectedItemSlug] = useState<string | null>(
        initialItemId ?? itemEntries[0]?.[0] ?? null,
    );
    const [selectedMtgId, setSelectedMtgId] = useState<string | null>(mtgCards[0]?.id ?? null);
    const [selectedYgoId, setSelectedYgoId] = useState<string | null>(yugiohCards[0]?.id ?? null);
    const [selectedWfId, setSelectedWfId] = useState<number | null>(
        warframeData?.items[0]?.id ?? null,
    );

    const [mtgSearch, setMtgSearch] = useState('');

    const [ygoSearch, setYgoSearch] = useState('');
    const [ygoCategoryFilter, setYgoCategoryFilter] = useState<YgoCategoryFilter>('all');
    const [ygoRarityFilter, setYgoRarityFilter] = useState<string>('all');
    const [ygoStatusFilter, setYgoStatusFilter] = useState<YgoStatusFilter>('all');
    const [ygoSort, setYgoSort] = useState<YgoSort>('name_asc');
    const [ygoPage, setYgoPage] = useState<number>(1);
    const [ygoPageSize, setYgoPageSize] = useState<number>(20);
    const [ygoViewMode, setYgoViewMode] = useState<'grid' | 'list'>('grid');
    const [ygoZoomImage, setYgoZoomImage] = useState<string | null>(null);

    const [wfSearch, setWfSearch] = useState('');
    const [wfCategoryFilter, setWfCategoryFilter] = useState<WfCategoryFilter>('all');
    const [wfPage, setWfPage] = useState<number>(1);
    const wfPageSize = 24;

    useEffect(() => {
        if (!ygoZoomImage) {
            return;
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setYgoZoomImage(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [ygoZoomImage]);

    const filteredMtg = useMemo(() => {
        const q = mtgSearch.trim().toLowerCase();
        if (!q) {
            return mtgCards;
        }
        return mtgCards.filter(
            (card) =>
                (card.name ?? '').toLowerCase().includes(q) ||
                card.set.toLowerCase().includes(q) ||
                (card.type_line ?? '').toLowerCase().includes(q),
        );
    }, [mtgCards, mtgSearch]);

    const ygoStats = useMemo(() => {
        let totalQty = 0;
        let totalVal = 0;
        let availableCount = 0;
        let soldCount = 0;
        for (const c of yugiohCards) {
            const qty = c.quantity || 1;
            totalQty += qty;
            const unit = parsePrice(c.card_price ?? c.price);
            totalVal += unit * qty;
            if (c.is_sold) {
                soldCount += 1;
            } else {
                availableCount += 1;
            }
        }
        return {
            totalQuantity: totalQty,
            uniqueCount: yugiohCards.length,
            totalValue: totalVal,
            availableCount,
            soldCount,
        };
    }, [yugiohCards]);

    const availableYgoRarities = useMemo(() => {
        const set = new Set<string>();
        for (const c of yugiohCards) {
            if (c.rarity) {
                set.add(c.rarity);
            }
        }
        return Array.from(set).sort();
    }, [yugiohCards]);

    const filteredYgo = useMemo(() => {
        const q = ygoSearch.trim().toLowerCase();
        const list = yugiohCards.filter((c) => {
            if (q) {
                const nameMatch = (c.name ?? '').toLowerCase().includes(q);
                const setMatch = c.setcode.toLowerCase().includes(q);
                const typeMatch = (c.type ?? '').toLowerCase().includes(q);
                if (!nameMatch && !setMatch && !typeMatch) {
                    return false;
                }
            }

            if (ygoCategoryFilter !== 'all') {
                const typeStr = `${c.type ?? ''} ${c.frame_type ?? ''}`.toLowerCase();
                const isExtra = ['fusion', 'synchro', 'xyz', 'link'].some((t) =>
                    typeStr.includes(t),
                );
                if (ygoCategoryFilter === 'monster') {
                    if (
                        isExtra ||
                        (!typeStr.includes('monster') &&
                            !['normal', 'effect', 'ritual', 'pendulum'].includes(
                                c.frame_type ?? '',
                            ))
                    ) {
                        return false;
                    }
                } else if (ygoCategoryFilter === 'spell') {
                    if (!typeStr.includes('spell') && c.frame_type !== 'spell') {
                        return false;
                    }
                } else if (ygoCategoryFilter === 'trap') {
                    if (!typeStr.includes('trap') && c.frame_type !== 'trap') {
                        return false;
                    }
                } else if (ygoCategoryFilter === 'extra' && !isExtra) {
                    return false;
                }
            }

            if (ygoRarityFilter !== 'all' && c.rarity !== ygoRarityFilter) {
                return false;
            }
            if (ygoStatusFilter === 'available' && c.is_sold) {
                return false;
            }
            if (ygoStatusFilter === 'sold' && !c.is_sold) {
                return false;
            }
            return true;
        });

        list.sort((a, b) => {
            if (ygoSort === 'name_asc') {
                return (a.name ?? a.setcode).localeCompare(b.name ?? b.setcode);
            }
            if (ygoSort === 'name_desc') {
                return (b.name ?? b.setcode).localeCompare(a.name ?? a.setcode);
            }
            if (ygoSort === 'price_desc') {
                return parsePrice(b.card_price ?? b.price) - parsePrice(a.card_price ?? a.price);
            }
            if (ygoSort === 'price_asc') {
                return parsePrice(a.card_price ?? a.price) - parsePrice(b.card_price ?? b.price);
            }
            if (ygoSort === 'rarity') {
                return (a.rarity ?? '').localeCompare(b.rarity ?? '');
            }
            if (ygoSort === 'quantity_desc') {
                return (b.quantity || 1) - (a.quantity || 1);
            }
            if (ygoSort === 'setcode') {
                return a.setcode.localeCompare(b.setcode);
            }
            return 0;
        });

        return list;
    }, [yugiohCards, ygoSearch, ygoCategoryFilter, ygoRarityFilter, ygoStatusFilter, ygoSort]);

    const totalYgoPages = useMemo(() => {
        if (ygoPageSize >= 9999) {
            return 1;
        }
        return Math.max(1, Math.ceil(filteredYgo.length / ygoPageSize));
    }, [filteredYgo.length, ygoPageSize]);

    const paginatedYgo = useMemo(() => {
        if (ygoPageSize >= 9999) {
            return filteredYgo;
        }
        const safePage = Math.min(ygoPage, totalYgoPages);
        const start = (safePage - 1) * ygoPageSize;
        return filteredYgo.slice(start, start + ygoPageSize);
    }, [filteredYgo, ygoPage, ygoPageSize, totalYgoPages]);

    const filteredWarframeItems = useMemo(() => {
        if (!warframeData?.items) {
            return [];
        }
        const q = wfSearch.trim().toLowerCase();
        return warframeData.items.filter((item) => {
            if (wfCategoryFilter !== 'all') {
                if (
                    wfCategoryFilter === 'warframes' &&
                    !['Warframe', 'Archwing', 'Nechramech'].includes(item.category)
                ) {
                    return false;
                }
                if (
                    wfCategoryFilter === 'weapons' &&
                    !['Primary', 'Secondary', 'Melee', 'ArchWeapon'].includes(item.category)
                ) {
                    return false;
                }
                if (wfCategoryFilter === 'mods' && !['Mod', 'Riven'].includes(item.category)) {
                    return false;
                }
                if (wfCategoryFilter === 'relics' && item.category !== 'Relic') {
                    return false;
                }
            }
            if (q) {
                const nameMatch = item.name.toLowerCase().includes(q);
                const typeMatch = item.item_type.toLowerCase().includes(q);
                const catMatch = item.category.toLowerCase().includes(q);
                if (!nameMatch && !typeMatch && !catMatch) {
                    return false;
                }
            }
            return true;
        });
    }, [warframeData, wfCategoryFilter, wfSearch]);

    const totalWfPages = useMemo(
        () => Math.max(1, Math.ceil(filteredWarframeItems.length / wfPageSize)),
        [filteredWarframeItems.length],
    );

    const paginatedWarframeItems = useMemo(() => {
        const safePage = Math.min(wfPage, totalWfPages);
        const start = (safePage - 1) * wfPageSize;
        return filteredWarframeItems.slice(start, start + wfPageSize);
    }, [filteredWarframeItems, wfPage, totalWfPages]);

    const resetYgoFilters = () => {
        setYgoSearch('');
        setYgoCategoryFilter('all');
        setYgoRarityFilter('all');
        setYgoStatusFilter('all');
        setYgoSort('name_asc');
        setYgoPage(1);
    };

    const selectTab = (tab: InventoryTab) => {
        setActiveTab(tab);
        if (tab === 'items' && !selectedItemSlug && itemEntries[0]) {
            setSelectedItemSlug(itemEntries[0][0]);
        } else if (tab === 'mtg' && !selectedMtgId && filteredMtg[0]) {
            setSelectedMtgId(filteredMtg[0].id);
        } else if (tab === 'yugioh') {
            setYgoPage(1);
            if (!selectedYgoId && filteredYgo[0]) {
                setSelectedYgoId(filteredYgo[0].id);
            }
        } else if (tab === 'warframe') {
            setWfPage(1);
            if (selectedWfId === null && filteredWarframeItems[0]) {
                setSelectedWfId(filteredWarframeItems[0].id);
            }
        }
    };

    const selectedItem = selectedItemSlug ? (items[selectedItemSlug] ?? null) : null;
    const selectedMtg = mtgCards.find((c) => c.id === selectedMtgId) ?? null;
    const selectedYgo = yugiohCards.find((c) => c.id === selectedYgoId) ?? null;
    const selectedWf = warframeData?.items.find((i) => i.id === selectedWfId) ?? null;

    const paddingSlotCount = Math.max(0, 20 - itemEntries.length);

    return (
        <>
            <Head title={language === 'es' ? 'Inventario' : 'Inventory'} />

            <div className="flex w-full flex-col gap-6">
                {/* PAGE TITLE */}
                <div className="w-full border-b border-[var(--border)] pb-4">
                    <h1 className="text-headline text-[var(--ink)]">
                        {language === 'es' ? 'Bolsa de Inventario' : 'Inventory Bag'}
                    </h1>
                </div>

                {/* TABS SWITCHER (exact order: RPG Bag, Yu-Gi-Oh!, Magic: The Gathering, Warframe) */}
                <div className="flex flex-wrap border-b border-[var(--border)]" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'items'}
                        onClick={() => selectTab('items')}
                        className={`focus-ring-signature border-b-2 px-4 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'items'
                                ? 'border-[var(--primary)] text-[var(--ink)]'
                                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        {language === 'es' ? 'Bolsa RPG' : 'RPG Bag'}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'yugioh'}
                        onClick={() => selectTab('yugioh')}
                        className={`focus-ring-signature border-b-2 px-4 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'yugioh'
                                ? 'border-[var(--primary)] text-[var(--ink)]'
                                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        Yu-Gi-Oh!
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'mtg'}
                        onClick={() => selectTab('mtg')}
                        className={`focus-ring-signature border-b-2 px-4 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'mtg'
                                ? 'border-[var(--primary)] text-[var(--ink)]'
                                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        Magic: The Gathering
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'warframe'}
                        onClick={() => selectTab('warframe')}
                        className={`focus-ring-signature border-b-2 px-4 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
                            activeTab === 'warframe'
                                ? 'border-[var(--primary)] text-[var(--ink)]'
                                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        Warframe
                    </button>
                </div>

                <div className="flex w-full flex-col items-start gap-12 lg:flex-row lg:gap-16">
                    {/* LEFT: Inventory Bag Grid */}
                    <section className="flex w-full flex-col gap-4 lg:w-7/12">
                        {/* RPG Bag View */}
                        {activeTab === 'items' && (
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-col gap-1">
                                    <h2 className="text-title text-[var(--ink)]">
                                        {language === 'es'
                                            ? 'Inventario Unificado'
                                            : 'Unified Inventory'}
                                    </h2>
                                    <p className="text-mono text-[10px] text-[var(--muted)]">
                                        {language === 'es'
                                            ? 'Haz clic en cualquier objeto de la ranura de inventario para inspeccionar sus detalles.'
                                            : 'Click on any item in the inventory slots to inspect its details.'}
                                    </p>
                                </div>

                                <div className="grid grid-cols-4 gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:grid-cols-5">
                                    {itemEntries.map(([slug, item]) => {
                                        const isSelected = selectedItemSlug === slug;
                                        return (
                                            <button
                                                key={slug}
                                                type="button"
                                                onClick={() => setSelectedItemSlug(slug)}
                                                className={`focus-ring-signature relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-lg border bg-[var(--surface-raised)] p-1 transition-all ${
                                                    isSelected
                                                        ? 'border-[var(--primary)] text-[var(--ink)] ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--bg)]'
                                                        : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                                                }`}
                                            >
                                                <div
                                                    className={`absolute top-0 left-0 h-1 w-full ${rarityBarClass(
                                                        item.rarity,
                                                    )}`}
                                                />
                                                <span className="text-2xl sm:text-3xl">
                                                    {item.icon || '📦'}
                                                </span>
                                                <span className="mt-1 w-full truncate px-1 text-center font-mono text-[9px] leading-tight">
                                                    {language === 'es' ? item.name_es : item.name}
                                                </span>
                                            </button>
                                        );
                                    })}

                                    {Array.from({ length: paddingSlotCount }).map((_, idx) => (
                                        <div
                                            key={`pad-${idx}`}
                                            className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] opacity-60 select-none"
                                        >
                                            <span className="font-mono text-xs">...</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Magic: The Gathering View */}
                        {activeTab === 'mtg' && (
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-title text-[var(--ink)]">
                                            Magic: The Gathering
                                        </h2>
                                        <p className="text-mono text-[10px] text-[var(--muted)]">
                                            {language === 'es'
                                                ? 'Haz clic en cualquier carta para ver sus estadísticas de Scryfall e ilustración.'
                                                : 'Click on any card to view its Scryfall stats and artwork.'}
                                        </p>
                                    </div>
                                    <div className="relative w-full sm:w-48">
                                        <input
                                            type="text"
                                            value={mtgSearch}
                                            onChange={(e) => setMtgSearch(e.target.value)}
                                            placeholder={
                                                language === 'es' ? 'Buscar MTG...' : 'Search MTG...'
                                            }
                                            className="w-full rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] transition-all focus:border-[var(--primary)] focus:outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid min-h-[300px] grid-cols-4 gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:grid-cols-5">
                                    {filteredMtg.map((card) => {
                                        const isSelected = selectedMtgId === card.id;
                                        return (
                                            <button
                                                key={card.id}
                                                type="button"
                                                onClick={() => setSelectedMtgId(card.id)}
                                                className={`focus-ring-signature group relative flex aspect-[2.5/3.5] flex-col items-center justify-center overflow-hidden rounded-md border bg-[var(--surface-raised)] p-1 transition-all ${
                                                    isSelected
                                                        ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--bg)]'
                                                        : 'border-[var(--border)] hover:border-[var(--ink)]'
                                                } ${card.is_sold ? 'opacity-60 grayscale' : ''}`}
                                            >
                                                {card.image_url ? (
                                                    <img
                                                        src={card.image_url}
                                                        alt={card.name ?? card.set}
                                                        className="h-full w-full rounded-sm object-cover"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="flex h-full flex-col items-center justify-center p-2 text-center">
                                                        <span className="text-mono text-[8px] uppercase text-[var(--muted)]">
                                                            {card.set}
                                                        </span>
                                                        <span className="mt-1 w-full truncate text-[9px] leading-tight font-bold text-[var(--ink)]">
                                                            {card.name ?? `#${card.number}`}
                                                        </span>
                                                    </div>
                                                )}

                                                {card.quantity > 1 && (
                                                    <span className="absolute top-1 right-1 z-10 rounded-sm border border-[var(--border)] bg-[var(--bg)] px-1 font-mono text-[8px] text-[var(--primary)]">
                                                        x{card.quantity}
                                                    </span>
                                                )}

                                                {card.is_sold && (
                                                    <span className="absolute bottom-1 left-1 z-10 rounded-sm border border-[var(--red)] bg-[var(--red)] px-1 font-mono text-[7px] font-bold text-white">
                                                        {language === 'es' ? 'VENDIDO' : 'SOLD'}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}

                                    {filteredMtg.length === 0 && (
                                        <div className="col-span-full flex flex-col items-center justify-center py-12 text-center text-[var(--muted)]">
                                            <span className="mb-1 text-xl">📭</span>
                                            <p className="text-mono text-xs">
                                                {language === 'es'
                                                    ? 'No se encontraron cartas de MTG.'
                                                    : 'No MTG cards found.'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Yu-Gi-Oh! View */}
                        {activeTab === 'yugioh' && (
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-col gap-3">
                                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                        <div className="flex flex-col gap-1">
                                            <h2 className="text-title flex items-center gap-2 text-[var(--ink)]">
                                                <span>Yu-Gi-Oh!</span>
                                                <span className="text-mono text-xs font-normal text-[var(--muted)]">
                                                    ({ygoStats.totalQuantity} cards /{' '}
                                                    {ygoStats.uniqueCount} unique)
                                                </span>
                                            </h2>
                                            <p className="text-mono text-[10px] text-[var(--muted)]">
                                                {language === 'es'
                                                    ? 'Busca, filtra e inspecciona tu colección de Yu-Gi-Oh! TCG.'
                                                    : 'Search, filter, and inspect your Yu-Gi-Oh! TCG collection.'}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 font-mono text-[10px]">
                                            <div className="flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1">
                                                <span className="uppercase text-[var(--muted)]">
                                                    {language === 'es' ? 'Valor Est.:' : 'Est. Value:'}
                                                </span>
                                                <span className="font-bold text-[var(--accent)]">
                                                    ${ygoStats.totalValue.toFixed(2)}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1">
                                                <span className="font-bold text-[var(--accent)]">
                                                    {ygoStats.availableCount}
                                                </span>
                                                <span className="text-[var(--muted)]">
                                                    {language === 'es' ? 'disp' : 'avail'}
                                                </span>
                                                {ygoStats.soldCount > 0 && (
                                                    <span className="text-[var(--muted)]">
                                                        / {ygoStats.soldCount} sold
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Search & Filters Toolbar */}
                                    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                                        <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                                            <div className="relative flex-1">
                                                <input
                                                    type="text"
                                                    value={ygoSearch}
                                                    onChange={(e) => {
                                                        setYgoSearch(e.target.value);
                                                        setYgoPage(1);
                                                    }}
                                                    placeholder={
                                                        language === 'es'
                                                            ? 'Buscar por nombre, código de set (ej. LOB-001) o tipo...'
                                                            : 'Search by name, set code (e.g. LOB-001), or type...'
                                                    }
                                                    className="w-full rounded border border-[var(--border)] bg-[var(--surface-raised)] py-1.5 pr-7 pl-8 font-mono text-xs text-[var(--ink)] transition-all focus:border-[var(--primary)] focus:outline-none"
                                                />
                                                <span className="absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-[var(--muted)]">
                                                    🔍
                                                </span>
                                                {ygoSearch && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setYgoSearch('');
                                                            setYgoPage(1);
                                                        }}
                                                        className="absolute top-1/2 right-2 -translate-y-1/2 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)] focus:outline-none"
                                                    >
                                                        &times;
                                                    </button>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1">
                                                {(
                                                    [
                                                        { id: 'all', en: 'All', es: 'Todos' },
                                                        {
                                                            id: 'monster',
                                                            en: 'Monsters',
                                                            es: 'Monstruos',
                                                        },
                                                        { id: 'spell', en: 'Spells', es: 'Magias' },
                                                        { id: 'trap', en: 'Traps', es: 'Trampas' },
                                                        {
                                                            id: 'extra',
                                                            en: 'Extra Deck',
                                                            es: 'Deck Extra',
                                                        },
                                                    ] as const
                                                ).map((cat) => (
                                                    <button
                                                        key={cat.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setYgoCategoryFilter(cat.id);
                                                            setYgoPage(1);
                                                        }}
                                                        className={`focus-ring-signature rounded border px-2 py-1 font-mono text-[10px] uppercase transition-all ${
                                                            ygoCategoryFilter === cat.id
                                                                ? 'border-[var(--primary)] bg-[var(--primary)] font-bold text-[var(--primary-ink)]'
                                                                : 'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)] hover:text-[var(--ink)]'
                                                        }`}
                                                    >
                                                        {language === 'es' ? cat.es : cat.en}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <select
                                                    value={ygoRarityFilter}
                                                    onChange={(e) => {
                                                        setYgoRarityFilter(e.target.value);
                                                        setYgoPage(1);
                                                    }}
                                                    className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 font-mono text-[11px] text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                                >
                                                    <option value="all">
                                                        {language === 'es'
                                                            ? 'Todas las Rarezas'
                                                            : 'All Rarities'}
                                                    </option>
                                                    {availableYgoRarities.map((rarity) => (
                                                        <option key={rarity} value={rarity}>
                                                            {rarity}
                                                        </option>
                                                    ))}
                                                </select>

                                                <select
                                                    value={ygoStatusFilter}
                                                    onChange={(e) => {
                                                        setYgoStatusFilter(
                                                            e.target.value as YgoStatusFilter,
                                                        );
                                                        setYgoPage(1);
                                                    }}
                                                    className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 font-mono text-[11px] text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                                >
                                                    <option value="all">
                                                        {language === 'es'
                                                            ? 'Todos los Estados'
                                                            : 'All Status'}
                                                    </option>
                                                    <option value="available">
                                                        {language === 'es'
                                                            ? 'Solo Disponibles'
                                                            : 'Available Only'}
                                                    </option>
                                                    <option value="sold">
                                                        {language === 'es'
                                                            ? 'Solo Vendidas'
                                                            : 'Sold Only'}
                                                    </option>
                                                </select>

                                                <select
                                                    value={ygoSort}
                                                    onChange={(e) =>
                                                        setYgoSort(e.target.value as YgoSort)
                                                    }
                                                    className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 font-mono text-[11px] text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                                >
                                                    <option value="name_asc">
                                                        {language === 'es'
                                                            ? 'Ordenar: Nombre (A-Z)'
                                                            : 'Sort: Name (A-Z)'}
                                                    </option>
                                                    <option value="name_desc">
                                                        {language === 'es'
                                                            ? 'Ordenar: Nombre (Z-A)'
                                                            : 'Sort: Name (Z-A)'}
                                                    </option>
                                                    <option value="price_desc">
                                                        {language === 'es'
                                                            ? 'Ordenar: Precio (Mayor)'
                                                            : 'Sort: Price (High-Low)'}
                                                    </option>
                                                    <option value="price_asc">
                                                        {language === 'es'
                                                            ? 'Ordenar: Precio (Menor)'
                                                            : 'Sort: Price (Low-High)'}
                                                    </option>
                                                    <option value="quantity_desc">
                                                        {language === 'es'
                                                            ? 'Ordenar: Cantidad'
                                                            : 'Sort: Quantity'}
                                                    </option>
                                                    <option value="setcode">
                                                        {language === 'es'
                                                            ? 'Ordenar: Código de Set'
                                                            : 'Sort: Set Code'}
                                                    </option>
                                                    <option value="rarity">
                                                        {language === 'es'
                                                            ? 'Ordenar: Rareza'
                                                            : 'Sort: Rarity'}
                                                    </option>
                                                </select>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <select
                                                    value={ygoPageSize}
                                                    onChange={(e) => {
                                                        setYgoPageSize(Number(e.target.value));
                                                        setYgoPage(1);
                                                    }}
                                                    className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 font-mono text-[11px] text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                                                >
                                                    <option value={10}>10 / pg</option>
                                                    <option value={20}>20 / pg</option>
                                                    <option value={50}>50 / pg</option>
                                                    <option value={9999}>
                                                        {language === 'es'
                                                            ? 'Mostrar Todo'
                                                            : 'Show All'}
                                                    </option>
                                                </select>

                                                <div className="flex overflow-hidden rounded border border-[var(--border)]">
                                                    <button
                                                        type="button"
                                                        onClick={() => setYgoViewMode('grid')}
                                                        className={`px-2 py-1 font-mono text-[11px] transition-all focus:outline-none ${
                                                            ygoViewMode === 'grid'
                                                                ? 'bg-[var(--primary)] font-bold text-[var(--primary-ink)]'
                                                                : 'bg-[var(--surface-raised)] text-[var(--muted)] hover:text-[var(--ink)]'
                                                        }`}
                                                        aria-label={
                                                            language === 'es'
                                                                ? 'Vista Cuadrícula'
                                                                : 'Grid View'
                                                        }
                                                        title="Grid View"
                                                    >
                                                        ⊞
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setYgoViewMode('list')}
                                                        className={`px-2 py-1 font-mono text-[11px] transition-all focus:outline-none ${
                                                            ygoViewMode === 'list'
                                                                ? 'bg-[var(--primary)] font-bold text-[var(--primary-ink)]'
                                                                : 'bg-[var(--surface-raised)] text-[var(--muted)] hover:text-[var(--ink)]'
                                                        }`}
                                                        aria-label={
                                                            language === 'es'
                                                                ? 'Vista Lista'
                                                                : 'List View'
                                                        }
                                                        title="List View"
                                                    >
                                                        ☰
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Grid Mode */}
                                {ygoViewMode === 'grid' && (
                                    <div className="grid min-h-[300px] grid-cols-4 gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:grid-cols-5">
                                        {paginatedYgo.map((card) => {
                                            const isSelected = selectedYgoId === card.id;
                                            return (
                                                <button
                                                    key={card.id}
                                                    type="button"
                                                    onClick={() => setSelectedYgoId(card.id)}
                                                    className={`focus-ring-signature group relative flex aspect-[2.5/3.5] flex-col items-center justify-center overflow-hidden rounded-md border bg-[var(--surface-raised)] p-1 transition-all ${
                                                        isSelected
                                                            ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--bg)]'
                                                            : 'border-[var(--border)] hover:border-[var(--ink)]'
                                                    } ${card.is_sold ? 'opacity-60 grayscale' : ''}`}
                                                >
                                                    {card.image_url ? (
                                                        <img
                                                            src={card.image_url}
                                                            alt={card.name ?? card.setcode}
                                                            className="h-full w-full rounded-sm object-cover"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full flex-col items-center justify-center p-2 text-center">
                                                            <span className="text-mono text-[8px] uppercase text-[var(--muted)]">
                                                                {card.setcode}
                                                            </span>
                                                            <span className="mt-1 w-full truncate text-[9px] leading-tight font-bold text-[var(--ink)]">
                                                                {card.name ?? card.setcode}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {card.quantity > 1 && (
                                                        <span className="absolute top-1 right-1 z-10 rounded-sm border border-[var(--border)] bg-[var(--bg)] px-1 font-mono text-[8px] text-[var(--primary)]">
                                                            x{card.quantity}
                                                        </span>
                                                    )}

                                                    {card.is_sold && (
                                                        <span className="absolute bottom-1 left-1 z-10 rounded-sm border border-[var(--red)] bg-[var(--red)] px-1 font-mono text-[7px] font-bold text-white">
                                                            {language === 'es'
                                                                ? 'VENDIDO'
                                                                : 'SOLD'}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}

                                        {filteredYgo.length === 0 && (
                                            <div className="col-span-full flex flex-col items-center justify-center gap-2 py-12 text-center text-[var(--muted)]">
                                                <span className="text-2xl">📭</span>
                                                <p className="text-mono text-xs text-[var(--ink)]">
                                                    {language === 'es'
                                                        ? 'No se encontraron cartas de Yu-Gi-Oh! con esos criterios.'
                                                        : 'No Yu-Gi-Oh! cards match your filter criteria.'}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={resetYgoFilters}
                                                    className="focus-ring-signature mt-1 rounded border border-[var(--primary)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--primary)] transition-all hover:bg-[var(--primary)] hover:text-[var(--primary-ink)]"
                                                >
                                                    {language === 'es'
                                                        ? 'Limpiar Filtros'
                                                        : 'Clear Filters'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* List Mode */}
                                {ygoViewMode === 'list' && (
                                    <div className="flex min-h-[300px] flex-col divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                                        {paginatedYgo.map((card) => {
                                            const isSelected = selectedYgoId === card.id;
                                            const displayPrice = card.card_price ?? card.price;
                                            return (
                                                <button
                                                    key={card.id}
                                                    type="button"
                                                    onClick={() => setSelectedYgoId(card.id)}
                                                    className={`focus-ring-signature flex w-full items-center justify-between gap-3 rounded p-2 text-left transition-all ${
                                                        isSelected
                                                            ? 'border-l-2 border-l-[var(--primary)] bg-[var(--surface-raised)]'
                                                            : 'hover:bg-[var(--surface-raised)]'
                                                    }`}
                                                >
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--bg)]">
                                                            {card.image_url ? (
                                                                <img
                                                                    src={card.image_url}
                                                                    alt={card.name ?? card.setcode}
                                                                    className="h-full w-full object-cover"
                                                                    loading="lazy"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full w-full items-center justify-center font-mono text-[8px] text-[var(--muted)]">
                                                                    YGO
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex min-w-0 flex-col">
                                                            <span className="truncate text-xs font-bold text-[var(--ink)]">
                                                                {card.name ?? card.setcode}
                                                            </span>
                                                            <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--muted)]">
                                                                <span className="font-semibold text-[var(--primary)]">
                                                                    {card.setcode}
                                                                </span>
                                                                {card.type && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <span className="truncate">
                                                                            {card.type}
                                                                        </span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-4 font-mono text-xs">
                                                        <span className="rounded border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
                                                            {card.rarity || 'Common'}
                                                        </span>
                                                        <span className="text-[var(--ink)]">
                                                            x{card.quantity}
                                                        </span>
                                                        <span className="font-bold text-[var(--accent)]">
                                                            {displayPrice
                                                                ? `$${parsePrice(displayPrice).toFixed(2)}`
                                                                : '-'}
                                                        </span>
                                                        <span
                                                            className={`text-[10px] uppercase ${
                                                                card.is_sold
                                                                    ? 'font-bold text-[var(--red)]'
                                                                    : 'text-[var(--accent)]'
                                                            }`}
                                                        >
                                                            {card.is_sold ? 'Sold' : 'Avail'}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}

                                        {filteredYgo.length === 0 && (
                                            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-[var(--muted)]">
                                                <span className="text-2xl">📭</span>
                                                <p className="text-mono text-xs text-[var(--ink)]">
                                                    {language === 'es'
                                                        ? 'No se encontraron cartas de Yu-Gi-Oh! con esos criterios.'
                                                        : 'No Yu-Gi-Oh! cards match your filter criteria.'}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={resetYgoFilters}
                                                    className="focus-ring-signature mt-1 rounded border border-[var(--primary)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--primary)] transition-all hover:bg-[var(--primary)] hover:text-[var(--primary-ink)]"
                                                >
                                                    {language === 'es'
                                                        ? 'Limpiar Filtros'
                                                        : 'Clear Filters'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Pagination Controls */}
                                {filteredYgo.length > ygoPageSize && ygoPageSize < 9999 && (
                                    <div className="mt-2 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-4 sm:flex-row">
                                        <span className="text-mono text-[10px] text-[var(--muted)]">
                                            {language === 'es'
                                                ? 'Mostrando página '
                                                : 'Showing page '}
                                            <span className="font-bold text-[var(--ink)]">
                                                {ygoPage}
                                            </span>
                                            {language === 'es' ? ' de ' : ' of '}
                                            <span className="font-bold text-[var(--ink)]">
                                                {totalYgoPages}
                                            </span>{' '}
                                            ({filteredYgo.length} cards)
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={ygoPage <= 1}
                                                onClick={() => {
                                                    const next = Math.max(1, ygoPage - 1);
                                                    setYgoPage(next);
                                                    const first =
                                                        filteredYgo[(next - 1) * ygoPageSize];
                                                    if (first) {
                                                        setSelectedYgoId(first.id);
                                                    }
                                                }}
                                                className={`rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--muted)] transition-all ${
                                                    ygoPage <= 1
                                                        ? 'cursor-not-allowed opacity-40'
                                                        : 'hover:border-[var(--ink)] hover:text-[var(--ink)]'
                                                }`}
                                            >
                                                Prev
                                            </button>
                                            <span className="px-2 py-0.5 font-mono text-xs text-[var(--ink)]">
                                                {ygoPage} / {totalYgoPages}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={ygoPage >= totalYgoPages}
                                                onClick={() => {
                                                    const next = Math.min(
                                                        totalYgoPages,
                                                        ygoPage + 1,
                                                    );
                                                    setYgoPage(next);
                                                    const first =
                                                        filteredYgo[(next - 1) * ygoPageSize];
                                                    if (first) {
                                                        setSelectedYgoId(first.id);
                                                    }
                                                }}
                                                className={`rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--muted)] transition-all ${
                                                    ygoPage >= totalYgoPages
                                                        ? 'cursor-not-allowed opacity-40'
                                                        : 'hover:border-[var(--ink)] hover:text-[var(--ink)]'
                                                }`}
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Warframe Profile & Inventory View */}
                        {activeTab === 'warframe' && (
                            <div className="flex flex-col gap-6">
                                {warframeData && (
                                    <div className="flex flex-col gap-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                                        <div className="flex flex-col items-start justify-between gap-4 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] font-mono text-xl font-semibold text-[var(--primary)]">
                                                    {(
                                                        warframeData.account_name?.charAt(0) || 'W'
                                                    ).toUpperCase()}
                                                </div>
                                                <div className="flex flex-col">
                                                    <div className="flex items-center gap-2">
                                                        <h2 className="text-headline text-xl font-bold text-[var(--ink)]">
                                                            {warframeData.account_name}
                                                        </h2>
                                                        <span className="rounded border border-[color-mix(in_oklch,var(--yellow)_35%,transparent)] bg-[color-mix(in_oklch,var(--yellow)_15%,transparent)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--yellow)]">
                                                            MR {warframeData.mastery_rank}
                                                        </span>
                                                    </div>
                                                    <span className="text-mono text-[11px] text-[var(--muted)]">
                                                        {language === 'es'
                                                            ? `Última sinc. ${warframeData.last_imported_human_es || 'recientemente'}`
                                                            : `Last synced ${warframeData.last_imported_human || 'recently'}`}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-2">
                                                <div className="flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-xs text-[var(--ink)]">
                                                    <span className="font-semibold text-[var(--accent)]">
                                                        {warframeData.total_warframes || 0}
                                                    </span>
                                                    <span className="text-[var(--muted)]">Frames</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-xs text-[var(--ink)]">
                                                    <span className="font-semibold text-[var(--primary)]">
                                                        {warframeData.total_weapons || 0}
                                                    </span>
                                                    <span className="text-[var(--muted)]">
                                                        {language === 'es' ? 'Armas' : 'Weapons'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-xs text-[var(--ink)]">
                                                    <span className="font-semibold text-[var(--accent)]">
                                                        {warframeData.total_mods || 0}
                                                    </span>
                                                    <span className="text-[var(--muted)]">Mods</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-xs text-[var(--ink)]">
                                                    <span className="font-semibold text-[var(--muted)]">
                                                        {warframeData.total_relics || 0}
                                                    </span>
                                                    <span className="text-[var(--muted)]">
                                                        {language === 'es' ? 'Reliquias' : 'Relics'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Economy Wallet Cards */}
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                            <div className="flex flex-col rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                                                <span className="text-mono text-[10px] uppercase text-[var(--muted)]">
                                                    {language === 'es' ? 'Créditos' : 'Credits'}
                                                </span>
                                                <span className="font-mono text-sm font-semibold text-[var(--ink)]">
                                                    🪙 {(warframeData.credits || 0).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex flex-col rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                                                <span className="text-mono text-[10px] uppercase text-[var(--muted)]">
                                                    Platinum
                                                </span>
                                                <span className="font-mono text-sm font-semibold text-[var(--primary)]">
                                                    💎 {(warframeData.platinum || 0).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex flex-col rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                                                <span className="text-mono text-[10px] uppercase text-[var(--muted)]">
                                                    {language === 'es'
                                                        ? 'Trazas del Vacío'
                                                        : 'Void Traces'}
                                                </span>
                                                <span className="font-mono text-sm font-semibold text-[var(--accent)]">
                                                    ⚡{' '}
                                                    {(warframeData.void_traces || 0).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex flex-col rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                                                <span className="text-mono text-[10px] uppercase text-[var(--muted)]">
                                                    Endo
                                                </span>
                                                <span className="font-mono text-sm font-semibold text-[var(--ink)]">
                                                    ✨ {(warframeData.endo || 0).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-3 font-mono text-[11px] text-[var(--muted)]">
                                            <span>
                                                {language === 'es'
                                                    ? 'Exportación de datos gracias a'
                                                    : 'Data export powered by'}
                                            </span>
                                            <a
                                                href="https://github.com/sainan/alecaframe-inventory-parser/"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="focus-ring-signature flex items-center gap-0.5 font-semibold text-[var(--accent)] transition-all hover:underline"
                                            >
                                                sainan/alecaframe-inventory-parser
                                                <span className="text-[9px]">↗</span>
                                            </a>
                                        </div>
                                    </div>
                                )}

                                {/* Filter Controls & Search */}
                                <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                                    <div className="flex flex-wrap gap-1.5">
                                        {(
                                            [
                                                { id: 'all', label: 'All' },
                                                { id: 'warframes', label: 'Warframes' },
                                                { id: 'weapons', label: 'Weapons' },
                                                { id: 'mods', label: 'Mods & Rivens' },
                                                { id: 'relics', label: 'Relics' },
                                            ] as const
                                        ).map((cat) => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => {
                                                    setWfCategoryFilter(cat.id);
                                                    setWfPage(1);
                                                }}
                                                className={`focus-ring-signature rounded-md px-3 py-1 font-mono text-xs transition-all ${
                                                    wfCategoryFilter === cat.id
                                                        ? 'bg-[var(--primary)] font-semibold text-[var(--primary-ink)]'
                                                        : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
                                                }`}
                                            >
                                                {cat.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="relative w-full sm:w-64">
                                        <input
                                            type="text"
                                            value={wfSearch}
                                            onChange={(e) => {
                                                setWfSearch(e.target.value);
                                                setWfPage(1);
                                            }}
                                            placeholder={
                                                language === 'es'
                                                    ? 'Filtrar inventario Warframe...'
                                                    : 'Filter Warframe inventory...'
                                            }
                                            className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] placeholder-[var(--muted)] transition-all focus:border-[var(--primary)] focus:outline-none"
                                        />
                                    </div>
                                </div>

                                {paginatedWarframeItems.length > 0 ? (
                                    <>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            {paginatedWarframeItems.map((item) => {
                                                const isSelected = selectedWfId === item.id;
                                                return (
                                                    <button
                                                        key={item.id}
                                                        type="button"
                                                        onClick={() => setSelectedWfId(item.id)}
                                                        className={`focus-ring-signature flex items-start gap-3 rounded-lg border bg-[var(--surface)] p-3 text-left transition-all ${
                                                            isSelected
                                                                ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--bg)]'
                                                                : 'border-[var(--border)] hover:border-[var(--primary)]'
                                                        }`}
                                                    >
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-1">
                                                            {item.image_url ? (
                                                                <img
                                                                    src={item.image_url}
                                                                    alt={item.name}
                                                                    className="h-full w-full object-contain"
                                                                    loading="lazy"
                                                                />
                                                            ) : (
                                                                <span className="font-mono text-xs text-[var(--muted)]">
                                                                    ❖
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="flex min-w-0 flex-1 flex-col">
                                                            <div className="flex items-center justify-between gap-1">
                                                                <span className="truncate text-xs font-semibold text-[var(--ink)]">
                                                                    {item.name}
                                                                </span>
                                                                <span className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[var(--accent)]">
                                                                    {item.category}
                                                                </span>
                                                            </div>

                                                            <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px]">
                                                                {item.level > 0 && (
                                                                    <span className="font-medium text-[var(--primary)]">
                                                                        Rank {item.level}
                                                                    </span>
                                                                )}
                                                                {item.formas > 0 && (
                                                                    <span className="text-[var(--accent)]">
                                                                        {item.formas} Formas
                                                                    </span>
                                                                )}
                                                                {item.fusion_rank !== null && (
                                                                    <span className="text-[var(--ink)]">
                                                                        Rank {item.fusion_rank}/
                                                                        {item.max_fusion_rank ?? 10}
                                                                    </span>
                                                                )}
                                                                {item.refinement && (
                                                                    <span className="font-semibold text-[var(--accent)]">
                                                                        {item.refinement}
                                                                    </span>
                                                                )}
                                                                {item.item_count > 1 && (
                                                                    <span className="ml-auto text-[var(--muted)]">
                                                                        x{item.item_count}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {filteredWarframeItems.length > wfPageSize && (
                                            <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-4 sm:flex-row">
                                                <span className="text-mono text-[10px] text-[var(--muted)]">
                                                    {language === 'es'
                                                        ? 'Mostrando página '
                                                        : 'Showing page '}
                                                    <span className="font-bold text-[var(--ink)]">
                                                        {wfPage}
                                                    </span>
                                                    {language === 'es' ? ' de ' : ' of '}
                                                    <span className="font-bold text-[var(--ink)]">
                                                        {totalWfPages}
                                                    </span>{' '}
                                                    ({filteredWarframeItems.length} items)
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={wfPage <= 1}
                                                        onClick={() =>
                                                            setWfPage(Math.max(1, wfPage - 1))
                                                        }
                                                        className={`rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--muted)] transition-all ${
                                                            wfPage <= 1
                                                                ? 'cursor-not-allowed opacity-40'
                                                                : 'hover:border-[var(--ink)] hover:text-[var(--ink)]'
                                                        }`}
                                                    >
                                                        Prev
                                                    </button>
                                                    <span className="px-2 py-0.5 font-mono text-xs text-[var(--ink)]">
                                                        {wfPage} / {totalWfPages}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={wfPage >= totalWfPages}
                                                        onClick={() =>
                                                            setWfPage(
                                                                Math.min(totalWfPages, wfPage + 1),
                                                            )
                                                        }
                                                        className={`rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-[10px] uppercase text-[var(--muted)] transition-all ${
                                                            wfPage >= totalWfPages
                                                                ? 'cursor-not-allowed opacity-40'
                                                                : 'hover:border-[var(--ink)] hover:text-[var(--ink)]'
                                                        }`}
                                                    >
                                                        Next
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[var(--muted)]">
                                        <span className="mb-2 text-3xl">❖</span>
                                        <p className="font-mono text-xs">
                                            {language === 'es'
                                                ? 'No se encontraron objetos de inventario de Warframe con esos filtros.'
                                                : 'No Warframe inventory items found matching filters.'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>

                    {/* RIGHT: Selected Item Details */}
                    <section className="flex w-full flex-col gap-4 lg:w-5/12">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-title text-[var(--ink)]">
                                {language === 'es' ? 'Inspección' : 'Inspection'}
                            </h2>
                            <p className="text-mono text-[10px] text-[var(--muted)]">
                                {language === 'es'
                                    ? 'Atributos y detalles del lore.'
                                    : 'Attributes & details lore.'}
                            </p>
                        </div>

                        {/* RPG Item Details */}
                        {activeTab === 'items' && selectedItem && (
                            <div className="card-bench flex w-full flex-col gap-6 rounded-lg border border-[var(--border)] p-6">
                                <div className="flex flex-col gap-1 border-b border-[var(--border)] pb-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="text-xl font-bold text-[var(--ink)]">
                                            {language === 'es'
                                                ? selectedItem.name_es
                                                : selectedItem.name}
                                        </h3>
                                        <span
                                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${rarityBadgeClasses(
                                                selectedItem.rarity,
                                            )}`}
                                        >
                                            {selectedItem.rarity}
                                        </span>
                                    </div>
                                    <span className="text-mono text-xs text-[var(--muted)]">
                                        {selectedItem.type}
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <span className="text-mono text-[10px] uppercase text-[var(--muted)]">
                                        {language === 'es'
                                            ? 'Descripción del Lore'
                                            : 'Lore Description'}
                                    </span>
                                    <p className="text-body text-sm italic text-[var(--ink)]">
                                        {language === 'es'
                                            ? selectedItem.desc_es
                                            : selectedItem.desc}
                                    </p>
                                </div>

                                <div className="flex flex-col gap-3">
                                    <span className="text-mono text-[10px] uppercase text-[var(--muted)]">
                                        {language === 'es' ? 'Efectos Activos' : 'Active Effects'}
                                    </span>
                                    <ul className="flex flex-col gap-1.5">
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
                                </div>

                                <div className="text-mono flex justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--muted)]">
                                    <div>
                                        <span>{language === 'es' ? 'Peso: ' : 'Weight: '}</span>
                                        <span className="text-[var(--ink)]">1.5 kg</span>
                                    </div>
                                    <div>
                                        <span>
                                            {language === 'es' ? 'Ranura: Bolsa' : 'Slot: Bag'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* MTG Card Details */}
                        {activeTab === 'mtg' && selectedMtg && (
                            <div className="card-bench flex w-full flex-col items-center gap-6 rounded-lg border border-[var(--border)] p-6 sm:flex-row sm:items-start">
                                {selectedMtg.image_url && (
                                    <div className="flex w-full justify-center sm:w-1/2">
                                        <img
                                            src={selectedMtg.image_url}
                                            alt={selectedMtg.name ?? selectedMtg.set}
                                            className="h-auto w-44 rounded-md border border-[var(--border)] object-contain transition-transform duration-200 hover:scale-105"
                                        />
                                    </div>
                                )}

                                <div className="flex w-full flex-1 flex-col gap-4">
                                    <div className="flex flex-col gap-1 border-b border-[var(--border)] pb-3">
                                        <h3 className="text-lg font-bold text-[var(--ink)]">
                                            {selectedMtg.name ??
                                                `${selectedMtg.set.toUpperCase()} #${selectedMtg.number}`}
                                        </h3>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {selectedMtg.type_line && (
                                                <span className="text-mono text-[10px] text-[var(--muted)]">
                                                    {selectedMtg.type_line}
                                                </span>
                                            )}
                                            {selectedMtg.mana_pips.length > 0 && (
                                                <div className="inline-flex items-center gap-1">
                                                    {selectedMtg.mana_pips.map((pip, idx) => (
                                                        <span
                                                            key={`${pip}-${idx}`}
                                                            style={manaPipStyle(pip)}
                                                            title={pip}
                                                            className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-black/15 font-mono text-xs leading-none font-bold uppercase"
                                                        >
                                                            {pip}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="text-mono grid grid-cols-2 gap-2 text-xs">
                                        <div className="text-[var(--muted)]">Set:</div>
                                        <div className="uppercase text-[var(--ink)]">
                                            {selectedMtg.set}
                                        </div>

                                        <div className="text-[var(--muted)]">Number:</div>
                                        <div className="text-[var(--ink)]">
                                            #{selectedMtg.number}
                                        </div>

                                        <div className="text-[var(--muted)]">Rarity:</div>
                                        <div className="capitalize text-[var(--ink)]">
                                            {selectedMtg.rarity ?? '-'}
                                        </div>

                                        <div className="text-[var(--muted)]">Quantity:</div>
                                        <div className="text-[var(--ink)]">
                                            {selectedMtg.quantity}
                                        </div>

                                        <div className="text-[var(--muted)]">Price (USD):</div>
                                        <div className="font-bold text-[var(--accent)]">
                                            {selectedMtg.price
                                                ? `$${parsePrice(selectedMtg.price).toFixed(2)}`
                                                : '-'}
                                        </div>

                                        <div className="text-[var(--muted)]">Status:</div>
                                        <div
                                            className={
                                                selectedMtg.is_sold
                                                    ? 'font-bold text-[var(--red)]'
                                                    : 'font-bold text-[var(--accent)]'
                                            }
                                        >
                                            {selectedMtg.is_sold
                                                ? language === 'es'
                                                    ? 'Vendido'
                                                    : 'Sold'
                                                : language === 'es'
                                                  ? 'Disponible'
                                                  : 'Available'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Yu-Gi-Oh! Card Details */}
                        {activeTab === 'yugioh' && selectedYgo && (
                            <div className="card-bench flex w-full flex-col items-center gap-6 rounded-lg border border-[var(--border)] p-6 sm:flex-row sm:items-start">
                                {selectedYgo.image_url && (
                                    <div className="group flex w-full flex-col items-center gap-2 sm:w-1/2">
                                        <button
                                            type="button"
                                            onClick={() => setYgoZoomImage(selectedYgo.image_url)}
                                            className="focus-ring-signature relative cursor-pointer overflow-hidden rounded-md border border-[var(--border)]"
                                        >
                                            <img
                                                src={selectedYgo.image_url}
                                                alt={selectedYgo.name ?? selectedYgo.setcode}
                                                className="h-auto w-44 rounded-md object-contain transition-transform duration-300 group-hover:scale-105"
                                            />
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 font-mono text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                                                🔍 Click to Zoom
                                            </div>
                                        </button>
                                    </div>
                                )}

                                <div className="flex w-full flex-1 flex-col gap-4">
                                    <div className="flex flex-col gap-1 border-b border-[var(--border)] pb-3">
                                        <h3 className="text-lg font-bold text-[var(--ink)]">
                                            {selectedYgo.name ?? selectedYgo.setcode}
                                        </h3>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {selectedYgo.type && (
                                                <span className="text-mono text-[10px] text-[var(--muted)]">
                                                    {selectedYgo.type}
                                                </span>
                                            )}
                                            {selectedYgo.rarity && (
                                                <span className="text-mono rounded-full border border-[var(--primary)] px-1.5 py-0.5 text-[9px] uppercase text-[var(--primary)]">
                                                    {selectedYgo.rarity}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="text-mono grid grid-cols-2 gap-2 text-xs">
                                        <div className="text-[var(--muted)]">Code:</div>
                                        <div className="font-bold text-[var(--ink)]">
                                            {selectedYgo.setcode}
                                        </div>

                                        <div className="text-[var(--muted)]">Rarity:</div>
                                        <div className="text-[var(--ink)]">
                                            {selectedYgo.rarity || 'Common'}
                                        </div>

                                        <div className="text-[var(--muted)]">Quantity:</div>
                                        <div className="text-[var(--ink)]">
                                            {selectedYgo.quantity}
                                        </div>

                                        <div className="text-[var(--muted)]">Set Price:</div>
                                        <div className="font-bold text-[var(--accent)]">
                                            {selectedYgo.price
                                                ? `$${parsePrice(selectedYgo.price).toFixed(2)}`
                                                : '-'}
                                        </div>

                                        <div className="text-[var(--muted)]">Card Price (TCG):</div>
                                        <div className="font-bold text-[var(--accent)]">
                                            {selectedYgo.card_price
                                                ? `$${parsePrice(selectedYgo.card_price).toFixed(2)}`
                                                : '-'}
                                        </div>

                                        {selectedYgo.quantity > 1 && (
                                            <>
                                                <div className="text-[var(--muted)]">Lot Value:</div>
                                                <div className="font-bold text-[var(--accent)]">
                                                    $
                                                    {(
                                                        parsePrice(
                                                            selectedYgo.card_price ??
                                                                selectedYgo.price,
                                                        ) * selectedYgo.quantity
                                                    ).toFixed(2)}
                                                </div>
                                            </>
                                        )}

                                        <div className="text-[var(--muted)]">Status:</div>
                                        <div
                                            className={
                                                selectedYgo.is_sold
                                                    ? 'font-bold text-[var(--red)]'
                                                    : 'font-bold text-[var(--accent)]'
                                            }
                                        >
                                            {selectedYgo.is_sold
                                                ? language === 'es'
                                                    ? 'Vendido'
                                                    : 'Sold'
                                                : language === 'es'
                                                  ? 'Disponible'
                                                  : 'Available'}
                                        </div>
                                    </div>

                                    {selectedYgo.name && (
                                        <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-3">
                                            <span className="text-mono text-[9px] uppercase text-[var(--muted)]">
                                                {language === 'es'
                                                    ? 'Enlaces de Base de Datos'
                                                    : 'Database Links'}
                                            </span>
                                            <div className="flex flex-wrap gap-2">
                                                <a
                                                    href={`https://db.ygoprodeck.com/card/?search=${encodeURIComponent(
                                                        selectedYgo.name,
                                                    )}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="focus-ring-signature text-mono flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 text-[10px] text-[var(--ink)] transition-all hover:border-[var(--primary)] hover:text-[var(--primary)]"
                                                >
                                                    <span>YGOPRODeck</span>
                                                    <span className="text-[8px]">↗</span>
                                                </a>
                                                <a
                                                    href={`https://www.tcgplayer.com/search/yugioh/product?q=${encodeURIComponent(
                                                        selectedYgo.name,
                                                    )}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="focus-ring-signature text-mono flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 text-[10px] text-[var(--ink)] transition-all hover:border-[var(--primary)] hover:text-[var(--primary)]"
                                                >
                                                    <span>TCGPlayer</span>
                                                    <span className="text-[8px]">↗</span>
                                                </a>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Warframe Item Details */}
                        {activeTab === 'warframe' && selectedWf && (
                            <div className="card-bench flex w-full flex-col gap-5 rounded-lg border border-[var(--border)] p-6">
                                <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-1.5">
                                            {selectedWf.image_url ? (
                                                <img
                                                    src={selectedWf.image_url}
                                                    alt={selectedWf.name}
                                                    className="h-full w-full object-contain"
                                                />
                                            ) : (
                                                <span className="font-mono text-sm text-[var(--muted)]">
                                                    ❖
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-col">
                                            <h3 className="text-lg font-bold text-[var(--ink)]">
                                                {selectedWf.name}
                                            </h3>
                                            <span className="text-mono break-all text-[10px] text-[var(--muted)]">
                                                {selectedWf.item_type}
                                            </span>
                                        </div>
                                    </div>
                                    <span className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--accent)]">
                                        {selectedWf.category}
                                    </span>
                                </div>

                                {selectedWf.description && (
                                    <p className="text-body text-xs text-[var(--ink)]">
                                        {selectedWf.description}
                                    </p>
                                )}

                                <div className="text-mono grid grid-cols-2 gap-2 text-xs">
                                    <div className="text-[var(--muted)]">Quantity:</div>
                                    <div className="text-[var(--ink)]">{selectedWf.item_count}</div>

                                    {selectedWf.level > 0 && (
                                        <>
                                            <div className="text-[var(--muted)]">Mastery Rank:</div>
                                            <div className="font-semibold text-[var(--primary)]">
                                                Rank {selectedWf.level}
                                            </div>
                                        </>
                                    )}

                                    {selectedWf.xp > 0 && (
                                        <>
                                            <div className="text-[var(--muted)]">Affinity (XP):</div>
                                            <div className="text-[var(--ink)]">
                                                {selectedWf.xp.toLocaleString()}
                                            </div>
                                        </>
                                    )}

                                    {selectedWf.formas > 0 && (
                                        <>
                                            <div className="text-[var(--muted)]">Formas:</div>
                                            <div className="text-[var(--accent)]">
                                                {selectedWf.formas}
                                            </div>
                                        </>
                                    )}

                                    {selectedWf.fusion_rank !== null && (
                                        <>
                                            <div className="text-[var(--muted)]">Fusion Rank:</div>
                                            <div className="text-[var(--ink)]">
                                                {selectedWf.fusion_rank}/
                                                {selectedWf.max_fusion_rank ?? 10}
                                            </div>
                                        </>
                                    )}

                                    {selectedWf.refinement && (
                                        <>
                                            <div className="text-[var(--muted)]">Refinement:</div>
                                            <div className="font-semibold text-[var(--accent)]">
                                                {selectedWf.refinement}
                                            </div>
                                        </>
                                    )}

                                    {selectedWf.riven_stats && (
                                        <>
                                            <div className="text-[var(--muted)]">Riven Rerolls:</div>
                                            <div className="text-[var(--yellow)]">
                                                {selectedWf.riven_stats.rerolls ?? 0} (MR{' '}
                                                {selectedWf.riven_stats.mastery_req ?? 8})
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Empty Inspection State */}
                        {((activeTab === 'items' && !selectedItem) ||
                            (activeTab === 'mtg' && !selectedMtg) ||
                            (activeTab === 'yugioh' && !selectedYgo) ||
                            (activeTab === 'warframe' && !selectedWf)) && (
                            <div className="card-bench flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-[var(--border)] p-6 text-center text-[var(--muted)]">
                                <span className="mb-2 text-3xl">🔍</span>
                                <p className="text-mono text-xs">
                                    {language === 'es'
                                        ? 'Selecciona un objeto/carta para inspeccionar'
                                        : 'Select an item/card to inspect'}
                                </p>
                            </div>
                        )}
                    </section>
                </div>

                {/* Yu-Gi-Oh! Image Lightbox Modal */}
                {ygoZoomImage && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) {
                                setYgoZoomImage(null);
                            }
                        }}
                    >
                        <div className="modal-lift relative flex w-full max-w-md flex-col items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
                            <button
                                type="button"
                                onClick={() => setYgoZoomImage(null)}
                                className="absolute top-2 right-3 font-mono text-lg text-[var(--muted)] hover:text-[var(--ink)] focus:outline-none"
                                aria-label="Close zoom"
                            >
                                &times;
                            </button>
                            <img
                                src={ygoZoomImage}
                                alt={selectedYgo?.name ?? 'Card Large View'}
                                className="max-h-[75vh] w-auto rounded-md border border-[var(--border)] object-contain"
                            />
                            <span className="text-mono text-xs text-[var(--muted)]">
                                {selectedYgo?.name ?? ''}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

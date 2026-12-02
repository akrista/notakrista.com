import { Head, router, useForm } from '@inertiajs/react';
import { type FormEvent, useMemo, useState } from 'react';

interface AdminCategoryRow {
    id: string;
    slug: string;
    name_en: string;
    name_es: string;
    icon: string | null;
    color_token: string | null;
    position: number;
}

interface AdminItemRow {
    id: string;
    slug: string;
    category_id: string | null;
    category_name: string | null;
    rarity: string;
    icon: string | null;
    image_url: string | null;
    name_en: string;
    name_es: string;
    type_en: string;
    type_es: string;
    desc_en: string;
    desc_es: string;
    stats: string[];
    loadout: string | null;
    equipment_slot: string | null;
    position: number;
}

interface MtgRow {
    id: string;
    set_code: string;
    number: string;
    name: string | null;
    type_line: string | null;
    mana_cost: string | null;
    rarity: string | null;
    price: string | null;
    image_url: string | null;
    quantity: number;
    is_sold: boolean;
}

interface YgoRow {
    id: string;
    setcode: string;
    quantity: number;
    is_sold: boolean;
    name: string | null;
    card_type: string | null;
    frame_type: string | null;
    rarity: string | null;
    price: string | null;
    card_price: string | null;
    image_url: string | null;
}

interface IndependenciaRow {
    id: string;
    deck: string;
    card_id: string;
    name: string;
    card_type: string;
    stars: number;
    monster_type: string | null;
    new_monster_type: string | null;
    attack: number;
    defense: number;
    description: string | null;
    effect: string | null;
}

interface WarframeRow {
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
    last_imported_at: string | null;
}

interface InventoryAdminProps {
    section:
        | 'items'
        | 'categories'
        | 'mtg-cards'
        | 'yugioh-cards'
        | 'independencia-cards'
        | 'warframe';
    categories: AdminCategoryRow[];
    items: AdminItemRow[];
    mtgCards: MtgRow[];
    yugiohCards: YgoRow[];
    independenciaCards: IndependenciaRow[];
    warframe: WarframeRow | null;
}

export default function InventoryAdmin({
    section,
    categories,
    items,
    mtgCards,
    yugiohCards,
    independenciaCards,
    warframe,
}: InventoryAdminProps) {
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const itemForm = useForm({
        slug: '',
        category_id: categories[0]?.id ?? '',
        rarity: 'common',
        icon: '⚔️',
        image_url: '',
        name_en: '',
        name_es: '',
        type_en: '',
        type_es: '',
        desc_en: '',
        desc_es: '',
        stats_text: '',
        loadout: '',
        equipment_slot: '',
        position: 0,
    });

    const catForm = useForm({
        slug: '',
        icon: '📦',
        color_token: 'muted',
        position: 0,
        name_en: '',
        name_es: '',
    });

    const mtgForm = useForm({
        set: '',
        number: '',
        quantity: 1,
        is_sold: false,
        name: '',
        type_line: '',
        mana_cost: '',
        rarity: '',
        price: '',
        image_url: '',
    });

    const ygoForm = useForm({
        setcode: '',
        quantity: 1,
        is_sold: false,
        name: '',
        type: '',
        frame_type: '',
        rarity: '',
        price: '',
        card_price: '',
        image_url: '',
    });

    const indForm = useForm({
        deck: '1',
        card_id: '',
        name: '',
        type: 'fire',
        stars: 0,
        monster_type: '',
        new_monster_type: '',
        attack: 0,
        defense: 0,
        description: '',
        effect: '',
    });

    const wfProfileForm = useForm({
        account_name: warframe?.account_name ?? 'akrista',
        mastery_rank: warframe?.mastery_rank ?? 0,
        active_avatar: warframe?.active_avatar ?? '',
    });

    const wfUploadForm = useForm<{ file: File | null; account_name: string }>({
        file: null,
        account_name: warframe?.account_name ?? 'akrista',
    });

    const filteredYgo = useMemo(() => {
        const q = search.trim().toLowerCase();
        const base = q
            ? yugiohCards.filter(
                  (c) =>
                      c.setcode.toLowerCase().includes(q) ||
                      (c.name ?? '').toLowerCase().includes(q),
              )
            : yugiohCards;
        return base.slice(0, 100);
    }, [yugiohCards, search]);

    const titles: Record<InventoryAdminProps['section'], string> = {
        items: 'RPG Items & Equipment',
        categories: 'Item Categories',
        'mtg-cards': 'Magic: The Gathering Collection',
        'yugioh-cards': 'Yu-Gi-Oh! Collection',
        'independencia-cards': 'Independencia Cards',
        warframe: 'Warframe Profile & AlecaFrame Import',
    };

    const openCreate = () => {
        setEditingId(null);
        itemForm.reset();
        catForm.reset();
        mtgForm.reset();
        ygoForm.reset();
        indForm.reset();
        setModalOpen(true);
    };

    const submitUpload = (e: FormEvent) => {
        e.preventDefault();
        wfUploadForm.post('/admin/warframe/import', {
            forceFormData: true,
        });
    };

    return (
        <>
            <Head title={`${titles[section]} · nk. studio`} />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center">
                    <div>
                        <span className="text-label text-[var(--muted)]">Inventory Management</span>
                        <h1 className="text-headline text-[var(--ink)]">{titles[section]}</h1>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {section === 'mtg-cards' && (
                            <button
                                type="button"
                                onClick={() => router.post('/admin/mtg-cards/sync')}
                                className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                            >
                                Sync with Scryfall
                            </button>
                        )}
                        {section === 'yugioh-cards' && (
                            <button
                                type="button"
                                onClick={() => router.post('/admin/yugioh-cards/sync')}
                                className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                            >
                                Sync with YGOPRODeck
                            </button>
                        )}
                        {section !== 'warframe' && (
                            <button
                                type="button"
                                onClick={openCreate}
                                className="focus-ring-signature rounded bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                            >
                                + Add Record
                            </button>
                        )}
                    </div>
                </div>

                {/* Items */}
                {section === 'items' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Item</th>
                                    <th className="px-4 py-3">Slug</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Rarity</th>
                                    <th className="px-4 py-3">Equipped</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {items.map((item) => (
                                    <tr key={item.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-sans font-semibold text-[var(--ink)]">
                                            {item.icon} {item.name_en}
                                        </td>
                                        <td className="px-4 py-3 text-[var(--muted)]">
                                            {item.slug}
                                        </td>
                                        <td className="px-4 py-3">{item.category_name ?? '—'}</td>
                                        <td className="px-4 py-3 uppercase">{item.rarity}</td>
                                        <td className="px-4 py-3">
                                            {item.loadout && item.equipment_slot
                                                ? `${item.loadout}_${item.equipment_slot}`
                                                : 'Bag'}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(item.id);
                                                    itemForm.setData({
                                                        slug: item.slug,
                                                        category_id: item.category_id ?? '',
                                                        rarity: item.rarity,
                                                        icon: item.icon ?? '',
                                                        image_url: item.image_url ?? '',
                                                        name_en: item.name_en,
                                                        name_es: item.name_es,
                                                        type_en: item.type_en,
                                                        type_es: item.type_es,
                                                        desc_en: item.desc_en,
                                                        desc_es: item.desc_es,
                                                        stats_text: item.stats.join('\n'),
                                                        loadout: item.loadout ?? '',
                                                        equipment_slot: item.equipment_slot ?? '',
                                                        position: item.position,
                                                    });
                                                    setModalOpen(true);
                                                }}
                                                className="text-[var(--primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/items/${item.id}`)
                                                }
                                                className="text-[var(--red)] hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {items.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-8 text-center text-[var(--muted)]"
                                        >
                                            No RPG items configured yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Categories */}
                {section === 'categories' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">EN / ES</th>
                                    <th className="px-4 py-3">Slug</th>
                                    <th className="px-4 py-3">Color</th>
                                    <th className="px-4 py-3 text-center">Position</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {categories.map((cat) => (
                                    <tr key={cat.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-sans font-semibold">
                                            {cat.icon} {cat.name_en} / {cat.name_es}
                                        </td>
                                        <td className="px-4 py-3 text-[var(--muted)]">
                                            {cat.slug}
                                        </td>
                                        <td className="px-4 py-3">{cat.color_token ?? 'muted'}</td>
                                        <td className="px-4 py-3 text-center">{cat.position}</td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(cat.id);
                                                    catForm.setData({
                                                        slug: cat.slug,
                                                        icon: cat.icon ?? '',
                                                        color_token: cat.color_token ?? 'muted',
                                                        position: cat.position,
                                                        name_en: cat.name_en,
                                                        name_es: cat.name_es,
                                                    });
                                                    setModalOpen(true);
                                                }}
                                                className="text-[var(--primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/categories/${cat.id}`)
                                                }
                                                className="text-[var(--red)] hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* MTG Cards */}
                {section === 'mtg-cards' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Card</th>
                                    <th className="px-4 py-3">Set #</th>
                                    <th className="px-4 py-3 text-center">Qty</th>
                                    <th className="px-4 py-3 text-right">Price</th>
                                    <th className="px-4 py-3 text-center">Sold</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {mtgCards.map((c) => (
                                    <tr key={c.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 font-sans font-semibold">
                                            {c.name ?? 'Not synced'}
                                        </td>
                                        <td className="px-4 py-3 uppercase text-[var(--muted)]">
                                            {c.set_code} #{c.number}
                                        </td>
                                        <td className="px-4 py-3 text-center">{c.quantity}</td>
                                        <td className="px-4 py-3 text-right text-[var(--accent)]">
                                            {c.price ? `$${c.price}` : '—'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {c.is_sold ? 'Sold' : 'Avail'}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(c.id);
                                                    mtgForm.setData({
                                                        set: c.set_code,
                                                        number: c.number,
                                                        quantity: c.quantity,
                                                        is_sold: c.is_sold,
                                                        name: c.name ?? '',
                                                        type_line: c.type_line ?? '',
                                                        mana_cost: c.mana_cost ?? '',
                                                        rarity: c.rarity ?? '',
                                                        price: c.price ?? '',
                                                        image_url: c.image_url ?? '',
                                                    });
                                                    setModalOpen(true);
                                                }}
                                                className="text-[var(--primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(`/admin/mtg-cards/${c.id}`)
                                                }
                                                className="text-[var(--red)] hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Yu-Gi-Oh! Cards */}
                {section === 'yugioh-cards' && (
                    <div className="flex flex-col gap-3">
                        <input
                            type="text"
                            placeholder="Filter 720+ prints by setcode or name (showing first 100 matches)..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
                        />
                        <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                            <table className="w-full text-left font-mono text-xs">
                                <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                    <tr>
                                        <th className="px-4 py-3">Name</th>
                                        <th className="px-4 py-3">Setcode</th>
                                        <th className="px-4 py-3">Rarity</th>
                                        <th className="px-4 py-3 text-center">Qty</th>
                                        <th className="px-4 py-3 text-right">TCG Price</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border)]">
                                    {filteredYgo.map((c) => (
                                        <tr
                                            key={c.id}
                                            className="hover:bg-[var(--surface-raised)]"
                                        >
                                            <td className="px-4 py-3 font-sans font-semibold">
                                                {c.name ?? 'Not synced'}
                                            </td>
                                            <td className="px-4 py-3 text-[var(--primary)]">
                                                {c.setcode}
                                            </td>
                                            <td className="px-4 py-3 text-[var(--muted)]">
                                                {c.rarity ?? '—'}
                                            </td>
                                            <td className="px-4 py-3 text-center">{c.quantity}</td>
                                            <td className="px-4 py-3 text-right text-[var(--accent)]">
                                                {c.card_price
                                                    ? `$${c.card_price}`
                                                    : c.price
                                                      ? `$${c.price}`
                                                      : '—'}
                                            </td>
                                            <td className="flex justify-end gap-2 px-4 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingId(c.id);
                                                        ygoForm.setData({
                                                            setcode: c.setcode,
                                                            quantity: c.quantity,
                                                            is_sold: c.is_sold,
                                                            name: c.name ?? '',
                                                            type: c.card_type ?? '',
                                                            frame_type: c.frame_type ?? '',
                                                            rarity: c.rarity ?? '',
                                                            price: c.price ?? '',
                                                            card_price: c.card_price ?? '',
                                                            image_url: c.image_url ?? '',
                                                        });
                                                        setModalOpen(true);
                                                    }}
                                                    className="text-[var(--primary)] hover:underline"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.delete(`/admin/yugioh-cards/${c.id}`)
                                                    }
                                                    className="text-[var(--red)] hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Independencia Cards */}
                {section === 'independencia-cards' && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                        <table className="w-full text-left font-mono text-xs">
                            <thead className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-[10px] uppercase text-[var(--muted)]">
                                <tr>
                                    <th className="px-4 py-3">Deck #</th>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Type</th>
                                    <th className="px-4 py-3 text-right">ATK / DEF</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {independenciaCards.map((c) => (
                                    <tr key={c.id} className="hover:bg-[var(--surface-raised)]">
                                        <td className="px-4 py-3 text-[var(--muted)]">
                                            D{c.deck} #{c.card_id}
                                        </td>
                                        <td className="px-4 py-3 font-sans font-semibold">
                                            {c.name}
                                        </td>
                                        <td className="px-4 py-3 uppercase">{c.card_type}</td>
                                        <td className="px-4 py-3 text-right">
                                            {c.attack} / {c.defense}
                                        </td>
                                        <td className="flex justify-end gap-2 px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.delete(
                                                        `/admin/independencia-cards/${c.id}`,
                                                    )
                                                }
                                                className="text-[var(--red)] hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Warframe Profile & AlecaFrame Import */}
                {section === 'warframe' && (
                    <div className="flex flex-col gap-6">
                        <form
                            onSubmit={submitUpload}
                            className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-title text-[var(--ink)]">
                                        Import AlecaFrame Data (`lastData.dat`)
                                    </h2>
                                    <p className="font-mono text-xs text-[var(--muted)]">
                                        Decrypts AES-128-CBC in-memory and replaces Warframe user
                                        inventory atomically.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => router.post('/admin/warframe/sync-catalog')}
                                    className="focus-ring-signature rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] hover:border-[var(--primary)]"
                                >
                                    Sync WFCD Catalog
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-4 font-mono text-xs sm:grid-cols-2">
                                <label className="flex flex-col gap-1">
                                    Account Display Name
                                    <input
                                        type="text"
                                        value={wfUploadForm.data.account_name}
                                        onChange={(e) =>
                                            wfUploadForm.setData('account_name', e.target.value)
                                        }
                                        className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[var(--ink)]"
                                    />
                                </label>
                                <label className="flex flex-col gap-1">
                                    Encrypted `lastData.dat` File
                                    <input
                                        type="file"
                                        required
                                        onChange={(e) =>
                                            wfUploadForm.setData(
                                                'file',
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                        className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                    />
                                </label>
                            </div>

                            <div>
                                <button
                                    type="submit"
                                    disabled={wfUploadForm.processing}
                                    className="focus-ring-signature rounded bg-[var(--primary)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[var(--primary-ink)]"
                                >
                                    {wfUploadForm.processing
                                        ? 'Importing...'
                                        : 'Upload & Import Snapshot'}
                                </button>
                            </div>
                        </form>

                        {warframe && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    wfProfileForm.post(`/admin/warframe/${warframe.id}`);
                                }}
                                className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 font-mono text-xs"
                            >
                                <h2 className="text-title font-sans text-[var(--ink)]">
                                    Current Profile Snapshot ({warframe.total_warframes} Frames ·{' '}
                                    {warframe.total_weapons} Weapons · {warframe.total_mods} Mods ·{' '}
                                    {warframe.total_relics} Relics)
                                </h2>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <label className="flex flex-col gap-1">
                                        Account Name
                                        <input
                                            type="text"
                                            required
                                            value={wfProfileForm.data.account_name}
                                            onChange={(e) =>
                                                wfProfileForm.setData(
                                                    'account_name',
                                                    e.target.value,
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Mastery Rank
                                        <input
                                            type="number"
                                            value={wfProfileForm.data.mastery_rank}
                                            onChange={(e) =>
                                                wfProfileForm.setData(
                                                    'mastery_rank',
                                                    Number(e.target.value),
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Active Avatar Path
                                        <input
                                            type="text"
                                            value={wfProfileForm.data.active_avatar}
                                            onChange={(e) =>
                                                wfProfileForm.setData(
                                                    'active_avatar',
                                                    e.target.value,
                                                )
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[var(--ink)]"
                                        />
                                    </label>
                                </div>
                                <div>
                                    <button
                                        type="submit"
                                        className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                    >
                                        Update Profile Metadata
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                {/* Modal Forms */}
                {modalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                        <div className="modal-lift max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 font-mono text-xs">
                            <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                                <h2 className="text-title font-sans text-[var(--ink)]">
                                    {editingId ? 'Edit Record' : 'New Record'}
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="text-lg text-[var(--muted)] hover:text-[var(--ink)]"
                                >
                                    &times;
                                </button>
                            </div>

                            {section === 'items' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const url = editingId
                                            ? `/admin/items/${editingId}`
                                            : '/admin/items';
                                        itemForm.post(url, {
                                            onSuccess: () => setModalOpen(false),
                                        });
                                    }}
                                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1">
                                        Slug
                                        <input
                                            type="text"
                                            required
                                            value={itemForm.data.slug}
                                            onChange={(e) =>
                                                itemForm.setData('slug', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Category
                                        <select
                                            value={itemForm.data.category_id}
                                            onChange={(e) =>
                                                itemForm.setData('category_id', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="">None</option>
                                            {categories.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name_en}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Name (EN)
                                        <input
                                            type="text"
                                            required
                                            value={itemForm.data.name_en}
                                            onChange={(e) =>
                                                itemForm.setData('name_en', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Name (ES)
                                        <input
                                            type="text"
                                            required
                                            value={itemForm.data.name_es}
                                            onChange={(e) =>
                                                itemForm.setData('name_es', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Rarity
                                        <select
                                            value={itemForm.data.rarity}
                                            onChange={(e) =>
                                                itemForm.setData('rarity', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="common">Common</option>
                                            <option value="rare">Rare</option>
                                            <option value="epic">Epic</option>
                                            <option value="legendary">Legendary</option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Icon
                                        <input
                                            type="text"
                                            value={itemForm.data.icon}
                                            onChange={(e) =>
                                                itemForm.setData('icon', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Loadout
                                        <select
                                            value={itemForm.data.loadout}
                                            onChange={(e) =>
                                                itemForm.setData('loadout', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="">None (Bag only)</option>
                                            <option value="ranked">Ranked</option>
                                            <option value="casual">Casual</option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Equipment Slot
                                        <select
                                            value={itemForm.data.equipment_slot}
                                            onChange={(e) =>
                                                itemForm.setData('equipment_slot', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        >
                                            <option value="">None</option>
                                            <option value="head">Head</option>
                                            <option value="chest">Chest</option>
                                            <option value="main_hand">Main Hand</option>
                                            <option value="off_hand">Off Hand</option>
                                            <option value="acc_1">Ring 1</option>
                                            <option value="acc_2">Ring 2</option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Stats (one per line)
                                        <textarea
                                            rows={3}
                                            value={itemForm.data.stats_text}
                                            onChange={(e) =>
                                                itemForm.setData('stats_text', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <div className="mt-2 flex justify-end sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Item
                                        </button>
                                    </div>
                                </form>
                            )}

                            {section === 'categories' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const url = editingId
                                            ? `/admin/categories/${editingId}`
                                            : '/admin/categories';
                                        catForm.post(url, { onSuccess: () => setModalOpen(false) });
                                    }}
                                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1">
                                        Slug
                                        <input
                                            type="text"
                                            required
                                            value={catForm.data.slug}
                                            onChange={(e) =>
                                                catForm.setData('slug', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Position
                                        <input
                                            type="number"
                                            value={catForm.data.position}
                                            onChange={(e) =>
                                                catForm.setData('position', Number(e.target.value))
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Name (EN)
                                        <input
                                            type="text"
                                            required
                                            value={catForm.data.name_en}
                                            onChange={(e) =>
                                                catForm.setData('name_en', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Name (ES)
                                        <input
                                            type="text"
                                            required
                                            value={catForm.data.name_es}
                                            onChange={(e) =>
                                                catForm.setData('name_es', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <div className="mt-2 flex justify-end sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Category
                                        </button>
                                    </div>
                                </form>
                            )}

                            {section === 'mtg-cards' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const url = editingId
                                            ? `/admin/mtg-cards/${editingId}`
                                            : '/admin/mtg-cards';
                                        mtgForm.post(url, { onSuccess: () => setModalOpen(false) });
                                    }}
                                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1">
                                        Set Code
                                        <input
                                            type="text"
                                            required
                                            value={mtgForm.data.set}
                                            onChange={(e) => mtgForm.setData('set', e.target.value)}
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Collector Number
                                        <input
                                            type="text"
                                            required
                                            value={mtgForm.data.number}
                                            onChange={(e) =>
                                                mtgForm.setData('number', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Quantity
                                        <input
                                            type="number"
                                            value={mtgForm.data.quantity}
                                            onChange={(e) =>
                                                mtgForm.setData('quantity', Number(e.target.value))
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex items-center gap-2 pt-4">
                                        <input
                                            type="checkbox"
                                            checked={mtgForm.data.is_sold}
                                            onChange={(e) =>
                                                mtgForm.setData('is_sold', e.target.checked)
                                            }
                                        />
                                        Sold
                                    </label>
                                    <div className="mt-2 flex justify-end sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save MTG Card
                                        </button>
                                    </div>
                                </form>
                            )}

                            {section === 'yugioh-cards' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const url = editingId
                                            ? `/admin/yugioh-cards/${editingId}`
                                            : '/admin/yugioh-cards';
                                        ygoForm.post(url, { onSuccess: () => setModalOpen(false) });
                                    }}
                                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1">
                                        Setcode
                                        <input
                                            type="text"
                                            required
                                            value={ygoForm.data.setcode}
                                            onChange={(e) =>
                                                ygoForm.setData('setcode', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Quantity
                                        <input
                                            type="number"
                                            value={ygoForm.data.quantity}
                                            onChange={(e) =>
                                                ygoForm.setData('quantity', Number(e.target.value))
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex items-center gap-2 sm:col-span-2">
                                        <input
                                            type="checkbox"
                                            checked={ygoForm.data.is_sold}
                                            onChange={(e) =>
                                                ygoForm.setData('is_sold', e.target.checked)
                                            }
                                        />
                                        Sold
                                    </label>
                                    <div className="mt-2 flex justify-end sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Yu-Gi-Oh! Card
                                        </button>
                                    </div>
                                </form>
                            )}

                            {section === 'independencia-cards' && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        indForm.post('/admin/independencia-cards', {
                                            onSuccess: () => setModalOpen(false),
                                        });
                                    }}
                                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1">
                                        Deck
                                        <input
                                            type="text"
                                            required
                                            value={indForm.data.deck}
                                            onChange={(e) =>
                                                indForm.setData('deck', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                        Card ID
                                        <input
                                            type="text"
                                            required
                                            value={indForm.data.card_id}
                                            onChange={(e) =>
                                                indForm.setData('card_id', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 sm:col-span-2">
                                        Name
                                        <input
                                            type="text"
                                            required
                                            value={indForm.data.name}
                                            onChange={(e) =>
                                                indForm.setData('name', e.target.value)
                                            }
                                            className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--ink)]"
                                        />
                                    </label>
                                    <div className="mt-2 flex justify-end sm:col-span-2">
                                        <button
                                            type="submit"
                                            className="rounded bg-[var(--primary)] px-4 py-2 font-semibold uppercase text-[var(--primary-ink)]"
                                        >
                                            Save Independencia Card
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

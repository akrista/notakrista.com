use laravel::inertia::{self, Page};

pub async fn foundry() -> Page {
    inertia::render("Foundry", ())
}

pub async fn skills() -> Page {
    inertia::render("Skills", ())
}

pub async fn stats() -> Page {
    inertia::render("Stats", ())
}

pub async fn todoticket() -> Page {
    inertia::render("Todoticket", ())
}

pub async fn character() -> Page {
    inertia::render(
        "PendingSlice",
        inertia::props! {
            titleEn => "Character Sheet: Equipment & Active Stack",
            titleEs => "Hoja de Personaje: Equipamiento y Stack Activo",
            sliceName => "Change 3 · rust-public-inventory-and-syncs",
            prodPath => "/character",
            summaryEn => "Equipped items and RPG build slots depend on the `items` and `categories` database models, scheduled next in Change 3.",
            summaryEs => "Los objetos equipados y ranuras de build dependen de los modelos `items` y `categories`, programados en el Cambio 3.",
        },
    )
}

pub async fn inventory() -> Page {
    inertia::render(
        "PendingSlice",
        inertia::props! {
            titleEn => "Inventory Bag",
            titleEs => "Bolsa de Inventario",
            sliceName => "Change 3 · rust-public-inventory-and-syncs",
            prodPath => "/inventory",
            summaryEn => "Hardware gear, MTG, Yu-Gi-Oh!, Independencia cards, and Warframe / AlecaFrame inventory pipelines are scheduled next in Change 3.",
            summaryEs => "El equipo físico, cartas MTG, Yu-Gi-Oh!, Independencia y el pipeline de Warframe / AlecaFrame están programados en el Cambio 3.",
        },
    )
}

pub async fn donations() -> Page {
    inertia::render(
        "PendingSlice",
        inertia::props! {
            titleEn => "Active Support Channels",
            titleEs => "Canales de Apoyo Activos",
            sliceName => "Change 4 · rust-donations-and-budget-snapshot",
            prodPath => "/donations",
            summaryEn => "Donation accounts and the live monthly public budget snapshot (`accounts`, `schedules`, `transactions`) are scheduled after catalog migrations.",
            summaryEs => "Las cuentas de donación y el resumen mensual público de gastos (`accounts`, `schedules`, `transactions`) se migrarán tras los catálogos.",
        },
    )
}

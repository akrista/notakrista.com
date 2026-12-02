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
            sliceName => "Change 4 · rust-character-and-inventory",
            prodPath => "/character",
            summaryEn => "Equipped items and RPG build slots depend on the `items` and `categories` database models, scheduled next in Change 4.",
            summaryEs => "Los objetos equipados y ranuras de build dependen de los modelos `items` y `categories`, programados en el Cambio 4.",
        },
    )
}

pub async fn inventory() -> Page {
    inertia::render(
        "PendingSlice",
        inertia::props! {
            titleEn => "Inventory Bag",
            titleEs => "Bolsa de Inventario",
            sliceName => "Change 4 · rust-character-and-inventory",
            prodPath => "/inventory",
            summaryEn => "Hardware gear, MTG, Yu-Gi-Oh!, Independencia cards, and Warframe / AlecaFrame inventory pipelines are scheduled next in Change 4.",
            summaryEs => "El equipo físico, cartas MTG, Yu-Gi-Oh!, Independencia y el pipeline de Warframe / AlecaFrame están programados en el Cambio 4.",
        },
    )
}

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

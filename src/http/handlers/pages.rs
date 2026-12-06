use laravel::inertia::{self, Page, props};

use crate::services::live_stats::current_live_stats;

pub async fn foundry() -> Page {
    inertia::render("Foundry", ())
}

pub async fn skills() -> Page {
    let live_stats = current_live_stats().await;
    inertia::render(
        "Skills",
        props! {
            steamLevel => live_stats.steam_level,
        },
    )
}

pub async fn stats() -> Page {
    let live_stats = current_live_stats().await;
    inertia::render(
        "Stats",
        props! {
            liveStats => live_stats,
        },
    )
}

pub async fn todoticket() -> Page {
    inertia::render("Todoticket", ())
}

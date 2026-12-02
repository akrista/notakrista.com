use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::services::budget::public_budget_snapshot;

pub async fn show() -> laravel::Result<Page> {
    let year_month = laravel::now().format("%Y-%m");
    let (snapshot, donation_accounts, target_goal) = public_budget_snapshot(&year_month).await?;

    Ok(inertia::render(
        "Donations",
        props! {
            donationAccounts => donation_accounts,
            snapshot => snapshot,
            targetGoal => target_goal,
        },
    ))
}

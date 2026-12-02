mod create_admin_user;
mod import_alecaframe;
mod inspire;
mod post_schedules;
mod sync_mtg_cards;
mod sync_warframe_catalog;
mod sync_yugioh_cards;

use laravel::schedule::{self, Schedule};

use crate::actions::post_schedule::post_due_schedules;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();
    schedule
        .call(run_daily_schedules)
        .daily_at("06:00")
        .name("budget:post-schedules");
    schedule.command("mtg:sync-cards").weekly();
    schedule.command("yugioh:sync-cards").weekly();
}

async fn run_daily_schedules() -> laravel::Result<()> {
    let today = laravel::time::today();
    post_due_schedules(today, false).await?;

    Ok(())
}

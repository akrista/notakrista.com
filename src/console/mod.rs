mod create_admin_user;
mod import_alecaframe;
mod inspire;
mod post_schedules;
mod sync_mtg_cards;
mod sync_stats;
mod sync_warframe_catalog;
mod sync_yugioh_cards;

use laravel::db::{self, col};
use laravel::schedule::{self, Schedule};

use crate::actions::post_schedule::post_due_schedules;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    spatie_health::integration::register_schedule(schedule);
    schedule.command("inspire").hourly();
    schedule.command("stats:sync").hourly();
    schedule
        .call(run_prune_expired_invitations)
        .daily()
        .name("teams:prune-expired-invitations");
    schedule
        .call(run_daily_schedules)
        .daily_at("06:00")
        .name("budget:post-schedules");
    schedule.command("mtg:sync-cards").weekly();
    schedule.command("yugioh:sync-cards").weekly();
}

pub async fn prune_expired_team_invitations() -> laravel::Result<u64> {
    let now_ts = laravel::now().timestamp();
    let deleted = db::table("team_invitations")
        .filter(col("expires_at").is_not_null() & col("expires_at").lt(now_ts))
        .delete()
        .await?;
    Ok(deleted)
}

async fn run_prune_expired_invitations() -> laravel::Result<()> {
    prune_expired_team_invitations().await?;
    Ok(())
}

async fn run_daily_schedules() -> laravel::Result<()> {
    let today = laravel::time::today();
    post_due_schedules(today, false).await?;

    Ok(())
}

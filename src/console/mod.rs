mod inspire;
mod post_schedules;

use laravel::schedule::{self, Schedule};

use crate::actions::post_schedule::post_due_schedules;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();
    schedule
        .call(run_daily_schedules)
        .daily_at("06:00")
        .name("budget:post-schedules");
}

async fn run_daily_schedules() -> laravel::Result<()> {
    let today = laravel::time::today();
    post_due_schedules(today, false).await?;

    Ok(())
}

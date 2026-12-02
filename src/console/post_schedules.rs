use laravel::console::{Console, command};

use crate::actions::post_schedule::post_due_schedules;

/// Post every active schedule whose next_run_on is on or before today.
#[command("budget:post-schedules")]
pub async fn post_schedules(
    /// Show what would be posted without writing.
    #[arg(long)]
    dry_run: bool,
    console: &mut Console,
) -> laravel::Result<()> {
    let today = laravel::time::today();
    let report = post_due_schedules(today, dry_run).await?;

    if report.posted == 0 && report.skipped == 0 {
        console.info("No schedules due.");
        return Ok(());
    }

    for line in &report.lines {
        console.line(line);
    }

    console.info(format!("Done. Posted: {}. Skipped: {}.", report.posted, report.skipped));

    Ok(())
}

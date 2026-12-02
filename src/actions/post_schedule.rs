use laravel::model::{create, update};
use laravel::time::civil::Date;

use crate::models::{Schedule, Transaction};

pub struct PostSchedulesReport {
    pub posted: usize,
    pub skipped: usize,
    pub lines: Vec<String>,
}

pub async fn post_schedule(mut schedule: Schedule, on: Date) -> laravel::Result<Option<Transaction>> {
    if !schedule.is_active || schedule.deleted_at.is_some() {
        return Ok(None);
    }

    let posted_at = if schedule.auto_post { Some(on) } else { None };

    let tx = create!(Transaction {
        id: laravel::str::uuid7().to_string(),
        account_id: schedule.account_id.clone(),
        category_id: schedule.category_id.clone(),
        memo: schedule.memo.clone(),
        payee_name: schedule.payee_name.clone(),
        amount: schedule.amount.clone(),
        direction: schedule.direction,
        occurred_on: on,
        posted_at: posted_at,
        is_public: schedule.is_public,
    })
    .await?;

    let next_date = schedule.cadence.advance(schedule.next_run_on);
    update!(schedule {
        last_run_on: Some(on),
        next_run_on: next_date,
    })
    .await?;

    Ok(Some(tx))
}

pub async fn post_due_schedules(on: Date, dry_run: bool) -> laravel::Result<PostSchedulesReport> {
    let due = Schedule::query()
        .filter(Schedule::is_active.eq(true) & Schedule::deleted_at.is_null() & Schedule::next_run_on.le(on))
        .order_by(Schedule::next_run_on.asc())
        .get()
        .await?;

    let mut report = PostSchedulesReport {
        posted: 0,
        skipped: 0,
        lines: Vec::new(),
    };

    for schedule in due {
        if dry_run {
            report.lines.push(format!(
                "Would post schedule #{} \"{}\" ({} {:?}) on {} [auto_post={}]",
                schedule.id,
                schedule.name,
                schedule.amount,
                schedule.direction,
                schedule.next_run_on,
                schedule.auto_post
            ));
            report.posted += 1;
            continue;
        }

        match post_schedule(schedule.clone(), on).await? {
            Some(tx) => {
                let posted_str = tx
                    .posted_at
                    .map(|d| d.to_string())
                    .unwrap_or_else(|| "pending".to_string());
                report.lines.push(format!(
                    "Posted schedule #{} \"{}\" -> transaction #{} [posted_at={}]",
                    schedule.id, schedule.name, tx.id, posted_str
                ));
                report.posted += 1;
            }
            None => {
                report.skipped += 1;
            }
        }
    }

    Ok(report)
}

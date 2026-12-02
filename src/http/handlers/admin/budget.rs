use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::actions::post_schedule::post_due_schedules;
use crate::models::Schedule;
use crate::services::budget::{decimal_to_f64, monthly_summary};

#[laravel::query]
pub struct BudgetQuery {
    pub month: Option<String>,
}

pub async fn show(Query(query): Query<BudgetQuery>) -> laravel::Result<Page> {
    let default_ym = laravel::now().format("%Y-%m");
    let ym = query
        .month
        .as_deref()
        .filter(|m| is_valid_year_month(m))
        .unwrap_or(&default_ym)
        .to_string();

    let summary = monthly_summary(&ym, false).await?;
    let today = laravel::time::today();
    let due_schedule_count = Schedule::query()
        .filter(Schedule::deleted_at.is_null() & Schedule::is_active.eq(true) & Schedule::next_run_on.le(today))
        .count()
        .await?;

    let prev_month = shift_year_month(&ym, -1);
    let next_month = shift_year_month(&ym, 1);

    Ok(inertia::render(
        "admin/Budget",
        props! {
            yearMonth => ym,
            currentMonth => default_ym,
            prevMonth => prev_month,
            nextMonth => next_month,
            summary => serde_json::json!({
                "yearMonth": summary.year_month,
                "monthLabel": summary.month_label,
                "income": decimal_to_f64(&summary.income),
                "spent": decimal_to_f64(&summary.spent),
                "net": decimal_to_f64(&summary.net),
                "transactionCount": summary.transaction_count,
                "categories": summary.categories,
                "previousMonths": summary.previous_months,
            }),
            dueScheduleCount => due_schedule_count,
        },
    ))
}

pub async fn post_due() -> laravel::Result<Redirect> {
    let today = laravel::time::today();
    let report = post_due_schedules(today, false).await?;

    Ok(Redirect::to("/admin/budget").with(
        "status",
        format!("Posted {} due schedule(s) ({} skipped).", report.posted, report.skipped),
    ))
}

fn is_valid_year_month(value: &str) -> bool {
    let Some((y, m)) = value.split_once('-') else {
        return false;
    };
    if y.len() != 4 || m.len() != 2 {
        return false;
    }
    let Ok(year) = y.parse::<i32>() else {
        return false;
    };
    let Ok(month) = m.parse::<u32>() else {
        return false;
    };
    (1970..=2100).contains(&year) && (1..=12).contains(&month)
}

fn shift_year_month(ym: &str, delta: i32) -> String {
    let Some((y, m)) = ym.split_once('-') else {
        return ym.to_string();
    };
    let Ok(year) = y.parse::<i32>() else {
        return ym.to_string();
    };
    let Ok(month) = m.parse::<i32>() else {
        return ym.to_string();
    };

    let total_months = year * 12 + (month - 1) + delta;
    let new_year = total_months.div_euclid(12);
    let new_month = total_months.rem_euclid(12) + 1;

    format!("{new_year:04}-{new_month:02}")
}

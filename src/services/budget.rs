use std::collections::{HashMap, HashSet};

use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::civil::Date;
use serde::Serialize;

use crate::models::{Account, Schedule, Transaction, TransactionCategory, TransactionDirection};

#[derive(Clone, Debug, Serialize)]
pub struct CategoryBreakdown {
    pub slug: String,
    pub name: String,
    pub icon: Option<String>,
    pub color_token: Option<String>,
    pub spent: f64,
    pub count: usize,
}

#[derive(Clone, Debug, Serialize)]
pub struct PreviousMonthSummary {
    pub year_month: String,
    pub label: String,
    pub income: f64,
    pub spent: f64,
}

#[derive(Clone, Debug, Serialize)]
pub struct BudgetTotals {
    pub income: f64,
    pub spent: f64,
    pub net: f64,
}

#[derive(Clone, Debug, Serialize)]
pub struct MonthlySummary {
    pub year_month: String,
    pub month_label: String,
    pub income: Decimal,
    pub spent: Decimal,
    pub net: Decimal,
    pub transaction_count: usize,
    pub categories: Vec<CategoryBreakdown>,
    pub previous_months: Vec<PreviousMonthSummary>,
}

#[derive(Clone, Debug, Serialize)]
pub struct PublicSnapshot {
    pub year_month: String,
    pub month_label: String,
    pub display_currency: String,
    pub totals: BudgetTotals,
    pub categories: Vec<CategoryBreakdown>,
    pub previous_months: Vec<PreviousMonthSummary>,
}

pub fn decimal_to_f64(value: &Decimal) -> f64 {
    value.with_scale(2).to_string().parse::<f64>().unwrap_or(0.0)
}

pub fn month_bounds(year_month: &str) -> laravel::Result<(Date, Date)> {
    let first: Date = format!("{year_month}-01").parse()?;
    let last = first.last_of_month();

    Ok((first, last))
}

pub async fn monthly_summary(year_month: &str, public_only: bool) -> laravel::Result<MonthlySummary> {
    let (start_date, end_date) = month_bounds(year_month)?;

    let rows = fetch_month_transactions(start_date, end_date, public_only).await?;

    let mut income = Decimal::from(0);
    let mut spent = Decimal::from(0);
    let mut outflow_category_ids: HashSet<String> = HashSet::new();
    let mut category_totals: HashMap<String, (Decimal, usize)> = HashMap::new();

    for row in &rows {
        match row.direction {
            TransactionDirection::Inflow => {
                income = &income + &row.amount;
            }
            TransactionDirection::Outflow => {
                spent = &spent + &row.amount;
                if let Some(cat_id) = &row.category_id {
                    outflow_category_ids.insert(cat_id.clone());
                    let entry = category_totals
                        .entry(cat_id.clone())
                        .or_insert_with(|| (Decimal::from(0), 0));
                    entry.0 = &entry.0 + &row.amount;
                    entry.1 += 1;
                }
            }
        }
    }

    let mut categories = Vec::new();
    if !outflow_category_ids.is_empty() {
        let id_list: Vec<String> = outflow_category_ids.into_iter().collect();
        let cat_models = TransactionCategory::query()
            .filter(TransactionCategory::id.is_in(&id_list) & TransactionCategory::deleted_at.is_null())
            .order_by(TransactionCategory::position.asc())
            .get()
            .await?;

        for cat in cat_models {
            if let Some((cat_spent, count)) = category_totals.get(&cat.id) {
                categories.push(CategoryBreakdown {
                    slug: cat.slug,
                    name: cat.name,
                    icon: cat.icon,
                    color_token: cat.color_token,
                    spent: decimal_to_f64(cat_spent),
                    count: *count,
                });
            }
        }

        categories.sort_by(|a, b| b.spent.partial_cmp(&a.spent).unwrap_or(std::cmp::Ordering::Equal));
    }

    let mut previous_months = Vec::with_capacity(3);
    for months_back in 1..=3_i64 {
        let prev_first = start_date.minus(months_back.months()).first_of_month();
        let prev_last = prev_first.last_of_month();
        let prev_ym = prev_first.format("%Y-%m");
        let prev_rows = fetch_month_transactions(prev_first, prev_last, public_only).await?;

        let mut prev_income = Decimal::from(0);
        let mut prev_spent = Decimal::from(0);
        for row in &prev_rows {
            match row.direction {
                TransactionDirection::Inflow => prev_income = &prev_income + &row.amount,
                TransactionDirection::Outflow => prev_spent = &prev_spent + &row.amount,
            }
        }

        previous_months.push(PreviousMonthSummary {
            year_month: prev_ym,
            label: prev_first.format("%b %Y"),
            income: decimal_to_f64(&prev_income),
            spent: decimal_to_f64(&prev_spent),
        });
    }

    let net = &income - &spent;

    Ok(MonthlySummary {
        year_month: year_month.to_string(),
        month_label: start_date.format("%B %Y"),
        income,
        spent,
        net,
        transaction_count: rows.len(),
        categories,
        previous_months,
    })
}

pub async fn public_budget_snapshot(year_month: &str) -> laravel::Result<(PublicSnapshot, Vec<Account>, f64)> {
    let summary = monthly_summary(year_month, true).await?;
    let donation_accounts = Account::active_donation_channels().await?;

    let (start_date, end_date) = month_bounds(year_month)?;
    let due_public_schedules = Schedule::query()
        .filter(
            Schedule::is_active.eq(true)
                & Schedule::is_public.eq(true)
                & Schedule::deleted_at.is_null()
                & Schedule::direction.eq(TransactionDirection::Outflow)
                & Schedule::next_run_on.between(start_date, end_date),
        )
        .get()
        .await?;

    let mut remaining_forecasted = Decimal::from(0);
    for sched in &due_public_schedules {
        remaining_forecasted = &remaining_forecasted + &sched.amount;
    }

    let target_goal_dec = &summary.spent + &remaining_forecasted;
    let target_goal = decimal_to_f64(&target_goal_dec);

    let snapshot = PublicSnapshot {
        year_month: summary.year_month,
        month_label: summary.month_label,
        display_currency: "USD".to_string(),
        totals: BudgetTotals {
            income: decimal_to_f64(&summary.income),
            spent: decimal_to_f64(&summary.spent),
            net: decimal_to_f64(&summary.net),
        },
        categories: summary.categories,
        previous_months: summary.previous_months,
    };

    Ok((snapshot, donation_accounts, target_goal))
}

async fn fetch_month_transactions(
    start_date: Date,
    end_date: Date,
    public_only: bool,
) -> laravel::Result<Vec<Transaction>> {
    let base_condition = Transaction::deleted_at.is_null() & Transaction::occurred_on.between(start_date, end_date);

    if public_only {
        Transaction::query()
            .filter(base_condition & Transaction::is_public.eq(true))
            .get()
            .await
    } else {
        Transaction::query().filter(base_condition).get().await
    }
}

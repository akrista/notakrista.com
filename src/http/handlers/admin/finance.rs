use std::collections::HashMap;

use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use laravel::validation::invalid;
use serde::Serialize;

use crate::actions::post_schedule::post_schedule;
use crate::models::{
    Account, AccountType, BillCadence, Schedule, Transaction, TransactionCategory, TransactionDirection,
};
use crate::services::budget::decimal_to_f64;
use crate::services::csv_export::csv_download_response;
use crate::services::media_uploads::{resolve_public_media_url, store_uploaded_image};

#[derive(Serialize)]
struct AdminAccountRow {
    id: String,
    name: String,
    #[serde(rename = "type")]
    account_type: AccountType,
    currency: String,
    opening_balance: String,
    icon: Option<String>,
    color_token: Option<String>,
    donation_url: Option<String>,
    donation_address: Option<String>,
    donation_account_number: Option<String>,
    donation_aba: Option<String>,
    donation_swift: Option<String>,
    donation_id_cedula: Option<String>,
    donation_instructions: Option<String>,
    donation_qr_image: Option<String>,
    notes: Option<String>,
    is_active: bool,
    has_donation_info: bool,
    position: i32,
}

#[derive(Serialize)]
struct AdminTransactionRow {
    id: String,
    account_id: String,
    account_name: String,
    category_id: Option<String>,
    category_name: Option<String>,
    payee_name: Option<String>,
    memo: Option<String>,
    amount: String,
    amount_num: f64,
    direction: TransactionDirection,
    occurred_on: String,
    posted_at: Option<String>,
    is_public: bool,
}

#[derive(Serialize)]
struct AdminScheduleRow {
    id: String,
    account_id: String,
    account_name: String,
    category_id: Option<String>,
    category_name: Option<String>,
    name: String,
    payee_name: Option<String>,
    memo: Option<String>,
    amount: String,
    cadence: BillCadence,
    direction: TransactionDirection,
    next_run_on: String,
    last_run_on: Option<String>,
    is_due: bool,
    auto_post: bool,
    is_public: bool,
    is_active: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct AccountForm {
    #[validate(required, max_length(255))]
    pub name: String,
    #[serde(rename = "type")]
    pub account_type: AccountType,
    #[validate(required, max_length(16))]
    pub currency: String,
    pub opening_balance: Option<String>,
    #[validate(max_length(16))]
    pub icon: Option<String>,
    #[validate(max_length(32))]
    pub color_token: Option<String>,
    #[serde(default)]
    pub position: i32,
    #[serde(default)]
    pub is_active: bool,
    pub notes: Option<String>,
    pub donation_url: Option<String>,
    pub donation_address: Option<String>,
    pub donation_account_number: Option<String>,
    pub donation_aba: Option<String>,
    pub donation_swift: Option<String>,
    pub donation_id_cedula: Option<String>,
    pub donation_instructions: Option<String>,
    pub donation_qr_image: Option<String>,
    pub donation_qr_file: Option<UploadedFile>,
    #[serde(default)]
    pub remove_qr_image: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct TransactionForm {
    #[validate(required)]
    pub account_id: String,
    pub category_id: Option<String>,
    #[validate(max_length(255))]
    pub payee_name: Option<String>,
    pub direction: TransactionDirection,
    #[validate(required)]
    pub amount: String,
    #[validate(required)]
    pub occurred_on: Date,
    pub posted_at: Option<Date>,
    #[serde(default)]
    pub is_public: bool,
    pub memo: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ScheduleForm {
    #[validate(required, max_length(255))]
    pub name: String,
    #[validate(required)]
    pub account_id: String,
    pub category_id: Option<String>,
    #[validate(max_length(255))]
    pub payee_name: Option<String>,
    pub direction: TransactionDirection,
    #[validate(required)]
    pub amount: String,
    pub cadence: BillCadence,
    #[validate(required)]
    pub next_run_on: Date,
    pub memo: Option<String>,
    #[serde(default)]
    pub auto_post: bool,
    #[serde(default)]
    pub is_public: bool,
    #[serde(default)]
    pub is_active: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct TransactionCategoryForm {
    #[validate(required, max_length(255))]
    pub name: String,
    #[validate(required, max_length(255))]
    pub slug: String,
    #[validate(max_length(16))]
    pub icon: Option<String>,
    #[validate(max_length(32))]
    pub color_token: Option<String>,
    #[serde(default)]
    pub position: i32,
    #[serde(default)]
    pub is_archived: bool,
}

#[laravel::query]
pub struct TransactionFilterQuery {
    pub month: Option<String>,
    pub account_id: Option<String>,
    pub direction: Option<TransactionDirection>,
}

async fn load_finance_lookups() -> laravel::Result<(Vec<Account>, Vec<TransactionCategory>)> {
    let accounts = Account::query()
        .filter(Account::deleted_at.is_null())
        .order_by(Account::position.asc())
        .get()
        .await?;
    let categories = TransactionCategory::query()
        .filter(TransactionCategory::deleted_at.is_null())
        .order_by(TransactionCategory::position.asc())
        .get()
        .await?;
    Ok((accounts, categories))
}

pub async fn accounts_index() -> laravel::Result<Page> {
    let (accounts, categories) = load_finance_lookups().await?;
    let rows: Vec<AdminAccountRow> = accounts
        .iter()
        .map(|acc| AdminAccountRow {
            id: acc.id.clone(),
            name: acc.name.clone(),
            account_type: acc.account_type,
            currency: acc.currency.clone(),
            opening_balance: acc.opening_balance.with_scale(2).to_string(),
            icon: acc.icon.clone(),
            color_token: acc.color_token.clone(),
            donation_url: acc.donation_url.clone(),
            donation_address: acc.donation_address.clone(),
            donation_account_number: acc.donation_account_number.clone(),
            donation_aba: acc.donation_aba.clone(),
            donation_swift: acc.donation_swift.clone(),
            donation_id_cedula: acc.donation_id_cedula.clone(),
            donation_instructions: acc.donation_instructions.clone(),
            donation_qr_image: resolve_public_media_url(acc.donation_qr_image.as_deref()),
            notes: acc.notes.clone(),
            is_active: acc.is_active,
            has_donation_info: acc.has_donation_details(),
            position: acc.position,
        })
        .collect();

    Ok(inertia::render(
        "admin/Finance",
        props! {
            section => "accounts",
            accounts => rows,
            accountOptions => accounts,
            categoryOptions => categories,
            transactions => Vec::<AdminTransactionRow>::new(),
            schedules => Vec::<AdminScheduleRow>::new(),
            filters => serde_json::json!({}),
        },
    ))
}

pub async fn accounts_store(Valid(form): Valid<AccountForm>) -> laravel::Result<Redirect> {
    let opening = parse_decimal_or_zero(form.opening_balance.as_deref())?;
    let qr_image = if let Some(ref file) = form.donation_qr_file {
        Some(store_uploaded_image(file, "donations", "donation_qr_file").await?)
    } else {
        resolve_public_media_url(form.donation_qr_image.as_deref())
    };
    create!(Account {
        id: laravel::str::uuid7().to_string(),
        name: form.name,
        account_type: form.account_type,
        currency: form.currency.to_uppercase(),
        opening_balance: opening,
        icon: form.icon,
        color_token: form.color_token,
        donation_url: form.donation_url,
        donation_address: form.donation_address,
        donation_account_number: form.donation_account_number,
        donation_aba: form.donation_aba,
        donation_swift: form.donation_swift,
        donation_id_cedula: form.donation_id_cedula,
        donation_instructions: form.donation_instructions,
        donation_qr_image: qr_image,
        notes: form.notes,
        is_active: form.is_active,
        position: form.position,
    })
    .await?;

    Ok(Redirect::to("/admin/accounts").with("status", "Account created."))
}

pub async fn accounts_update(Params(id): Params<String>, Valid(form): Valid<AccountForm>) -> laravel::Result<Redirect> {
    let mut acc = Account::query()
        .filter(Account::id.eq(&id) & Account::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let opening = parse_decimal_or_zero(form.opening_balance.as_deref())?;
    let qr_image = if let Some(ref file) = form.donation_qr_file {
        Some(store_uploaded_image(file, "donations", "donation_qr_file").await?)
    } else if form.remove_qr_image {
        None
    } else {
        resolve_public_media_url(form.donation_qr_image.as_deref()).or_else(|| acc.donation_qr_image.clone())
    };
    update!(acc {
        name: form.name,
        account_type: form.account_type,
        currency: form.currency.to_uppercase(),
        opening_balance: opening,
        icon: form.icon,
        color_token: form.color_token,
        donation_url: form.donation_url,
        donation_address: form.donation_address,
        donation_account_number: form.donation_account_number,
        donation_aba: form.donation_aba,
        donation_swift: form.donation_swift,
        donation_id_cedula: form.donation_id_cedula,
        donation_instructions: form.donation_instructions,
        donation_qr_image: qr_image,
        notes: form.notes,
        is_active: form.is_active,
        position: form.position,
    })
    .await?;

    Ok(Redirect::to("/admin/accounts").with("status", "Account updated."))
}

pub async fn accounts_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut acc = Account::query()
        .filter(Account::id.eq(&id) & Account::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(acc {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/accounts").with("status", "Account archived."))
}

pub async fn transactions_index(Query(filters): Query<TransactionFilterQuery>) -> laravel::Result<Page> {
    let (accounts, categories) = load_finance_lookups().await?;
    let acc_map: HashMap<String, String> = accounts
        .iter()
        .map(|a| (a.id.clone(), format!("{} ({})", a.name, a.currency)))
        .collect();
    let cat_map: HashMap<String, String> = categories
        .iter()
        .map(|c| {
            (
                c.id.clone(),
                format!("{} {}", c.icon.as_deref().unwrap_or("🏷️"), c.name),
            )
        })
        .collect();

    let mut tx_rows = Transaction::query()
        .filter(Transaction::deleted_at.is_null())
        .order_by(Transaction::occurred_on.desc())
        .get()
        .await?;

    if let Some(ref aid) = filters.account_id
        && !aid.is_empty()
    {
        tx_rows.retain(|t| &t.account_id == aid);
    }
    if let Some(dir) = filters.direction {
        tx_rows.retain(|t| t.direction == dir);
    }
    if let Some(ref ym) = filters.month
        && !ym.is_empty()
    {
        tx_rows.retain(|t| t.occurred_on.to_string().starts_with(ym));
    }

    let formatted: Vec<AdminTransactionRow> = tx_rows
        .into_iter()
        .map(|t| AdminTransactionRow {
            id: t.id,
            account_name: acc_map
                .get(&t.account_id)
                .cloned()
                .unwrap_or_else(|| t.account_id.clone()),
            account_id: t.account_id,
            category_name: t.category_id.as_ref().and_then(|cid| cat_map.get(cid).cloned()),
            category_id: t.category_id,
            payee_name: t.payee_name,
            memo: t.memo,
            amount: t.amount.with_scale(2).to_string(),
            amount_num: decimal_to_f64(&t.amount),
            direction: t.direction,
            occurred_on: t.occurred_on.to_string(),
            posted_at: t.posted_at.map(|d| d.to_string()),
            is_public: t.is_public,
        })
        .collect();

    Ok(inertia::render(
        "admin/Finance",
        props! {
            section => "transactions",
            accounts => Vec::<AdminAccountRow>::new(),
            accountOptions => accounts,
            categoryOptions => categories,
            transactions => formatted,
            schedules => Vec::<AdminScheduleRow>::new(),
            filters => serde_json::json!({
                "month": filters.month,
                "account_id": filters.account_id,
                "direction": filters.direction,
            }),
        },
    ))
}

pub async fn transactions_export_csv(Query(filters): Query<TransactionFilterQuery>) -> laravel::Result<Response> {
    let (accounts, categories) = load_finance_lookups().await?;
    let acc_map: HashMap<String, (String, String)> =
        accounts.into_iter().map(|a| (a.id, (a.name, a.currency))).collect();
    let cat_map: HashMap<String, String> = categories.into_iter().map(|c| (c.id, c.name)).collect();

    let mut tx_rows = Transaction::query()
        .filter(Transaction::deleted_at.is_null())
        .order_by(Transaction::occurred_on.desc())
        .get()
        .await?;

    if let Some(ref aid) = filters.account_id
        && !aid.is_empty()
    {
        tx_rows.retain(|t| &t.account_id == aid);
    }
    if let Some(dir) = filters.direction {
        tx_rows.retain(|t| t.direction == dir);
    }
    if let Some(ref ym) = filters.month
        && !ym.is_empty()
    {
        tx_rows.retain(|t| t.occurred_on.to_string().starts_with(ym));
    }

    let rows: Vec<Vec<String>> = tx_rows
        .into_iter()
        .map(|t| {
            let (account_name, currency) = acc_map
                .get(&t.account_id)
                .cloned()
                .unwrap_or_else(|| (t.account_id.clone(), String::new()));
            let category_name = t
                .category_id
                .as_ref()
                .and_then(|cid| cat_map.get(cid).cloned())
                .unwrap_or_default();
            let direction = match t.direction {
                TransactionDirection::Inflow => "inflow",
                TransactionDirection::Outflow => "outflow",
            };

            vec![
                t.id,
                t.occurred_on.to_string(),
                direction.to_owned(),
                t.amount.with_scale(2).to_string(),
                currency,
                account_name,
                category_name,
                t.payee_name.unwrap_or_default(),
                t.memo.unwrap_or_default(),
                t.posted_at.map(|d| d.to_string()).unwrap_or_default(),
                if t.is_public { "true" } else { "false" }.to_owned(),
            ]
        })
        .collect();

    let filename = match filters.month.as_deref().filter(|m| !m.is_empty()) {
        Some(ym) => format!("transactions-{ym}.csv"),
        None => "transactions.csv".to_owned(),
    };

    Ok(csv_download_response(
        &filename,
        &[
            "id",
            "occurred_on",
            "direction",
            "amount",
            "currency",
            "account",
            "category",
            "payee_name",
            "memo",
            "posted_at",
            "is_public",
        ],
        &rows,
    ))
}

pub async fn transactions_store(Valid(form): Valid<TransactionForm>) -> laravel::Result<Redirect> {
    let amount = parse_positive_decimal(&form.amount)?;
    create!(Transaction {
        id: laravel::str::uuid7().to_string(),
        account_id: form.account_id,
        category_id: form.category_id.filter(|s| !s.is_empty()),
        payee_name: form.payee_name,
        memo: form.memo,
        amount: amount,
        direction: form.direction,
        occurred_on: form.occurred_on,
        posted_at: form.posted_at,
        is_public: form.is_public,
    })
    .await?;

    Ok(Redirect::to("/admin/transactions").with("status", "Transaction recorded."))
}

pub async fn transactions_update(
    Params(id): Params<String>,
    Valid(form): Valid<TransactionForm>,
) -> laravel::Result<Redirect> {
    let mut tx = Transaction::query()
        .filter(Transaction::id.eq(&id) & Transaction::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let amount = parse_positive_decimal(&form.amount)?;
    update!(tx {
        account_id: form.account_id,
        category_id: form.category_id.filter(|s| !s.is_empty()),
        payee_name: form.payee_name,
        memo: form.memo,
        amount: amount,
        direction: form.direction,
        occurred_on: form.occurred_on,
        posted_at: form.posted_at,
        is_public: form.is_public,
    })
    .await?;

    Ok(Redirect::to("/admin/transactions").with("status", "Transaction updated."))
}

pub async fn transactions_toggle_posted(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut tx = Transaction::query()
        .filter(Transaction::id.eq(&id) & Transaction::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let next_posted = if tx.posted_at.is_some() {
        None
    } else {
        Some(laravel::time::today())
    };

    update!(tx { posted_at: next_posted }).await?;

    let msg = if next_posted.is_some() {
        "Transaction marked as posted."
    } else {
        "Transaction marked as unposted."
    };

    Ok(Redirect::to("/admin/transactions").with("status", msg))
}

pub async fn transactions_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut tx = Transaction::query()
        .filter(Transaction::id.eq(&id) & Transaction::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(tx {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/transactions").with("status", "Transaction deleted."))
}

pub async fn schedules_index() -> laravel::Result<Page> {
    let (accounts, categories) = load_finance_lookups().await?;
    let acc_map: HashMap<String, String> = accounts
        .iter()
        .map(|a| (a.id.clone(), format!("{} ({})", a.name, a.currency)))
        .collect();
    let cat_map: HashMap<String, String> = categories
        .iter()
        .map(|c| {
            (
                c.id.clone(),
                format!("{} {}", c.icon.as_deref().unwrap_or("🏷️"), c.name),
            )
        })
        .collect();

    let today = laravel::time::today();
    let rows = Schedule::query()
        .filter(Schedule::deleted_at.is_null())
        .order_by(Schedule::next_run_on.asc())
        .get()
        .await?;

    let formatted: Vec<AdminScheduleRow> = rows
        .into_iter()
        .map(|s| AdminScheduleRow {
            id: s.id,
            account_name: acc_map
                .get(&s.account_id)
                .cloned()
                .unwrap_or_else(|| s.account_id.clone()),
            account_id: s.account_id,
            category_name: s.category_id.as_ref().and_then(|cid| cat_map.get(cid).cloned()),
            category_id: s.category_id,
            name: s.name,
            payee_name: s.payee_name,
            memo: s.memo,
            amount: s.amount.with_scale(2).to_string(),
            cadence: s.cadence,
            direction: s.direction,
            is_due: s.is_active && s.next_run_on <= today,
            next_run_on: s.next_run_on.to_string(),
            last_run_on: s.last_run_on.map(|d| d.to_string()),
            auto_post: s.auto_post,
            is_public: s.is_public,
            is_active: s.is_active,
        })
        .collect();

    Ok(inertia::render(
        "admin/Finance",
        props! {
            section => "schedules",
            accounts => Vec::<AdminAccountRow>::new(),
            accountOptions => accounts,
            categoryOptions => categories,
            transactions => Vec::<AdminTransactionRow>::new(),
            schedules => formatted,
            filters => serde_json::json!({}),
        },
    ))
}

pub async fn schedules_store(Valid(form): Valid<ScheduleForm>) -> laravel::Result<Redirect> {
    let amount = parse_positive_decimal(&form.amount)?;
    create!(Schedule {
        id: laravel::str::uuid7().to_string(),
        account_id: form.account_id,
        category_id: form.category_id.filter(|s| !s.is_empty()),
        name: form.name,
        payee_name: form.payee_name,
        memo: form.memo,
        amount: amount,
        cadence: form.cadence,
        direction: form.direction,
        next_run_on: form.next_run_on,
        last_run_on: None,
        auto_post: form.auto_post,
        is_public: form.is_public,
        is_active: form.is_active,
    })
    .await?;

    Ok(Redirect::to("/admin/schedules").with("status", "Schedule created."))
}

pub async fn schedules_update(
    Params(id): Params<String>,
    Valid(form): Valid<ScheduleForm>,
) -> laravel::Result<Redirect> {
    let mut sched = Schedule::query()
        .filter(Schedule::id.eq(&id) & Schedule::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let amount = parse_positive_decimal(&form.amount)?;
    update!(sched {
        account_id: form.account_id,
        category_id: form.category_id.filter(|s| !s.is_empty()),
        name: form.name,
        payee_name: form.payee_name,
        memo: form.memo,
        amount: amount,
        cadence: form.cadence,
        direction: form.direction,
        next_run_on: form.next_run_on,
        auto_post: form.auto_post,
        is_public: form.is_public,
        is_active: form.is_active,
    })
    .await?;

    Ok(Redirect::to("/admin/schedules").with("status", "Schedule updated."))
}

pub async fn schedules_post_now(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let sched = Schedule::query()
        .filter(Schedule::id.eq(&id) & Schedule::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let name = sched.name.clone();
    let today = laravel::time::today();
    let created = post_schedule(sched, today).await?;

    let status = if created.is_some() {
        format!("Posted schedule \"{name}\" and advanced next run date.")
    } else {
        format!("Schedule \"{name}\" is inactive and was skipped.")
    };

    Ok(Redirect::to("/admin/schedules").with("status", status))
}

pub async fn schedules_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut sched = Schedule::query()
        .filter(Schedule::id.eq(&id) & Schedule::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(sched {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/schedules").with("status", "Schedule deleted."))
}

pub async fn categories_index() -> laravel::Result<Page> {
    let (accounts, categories) = load_finance_lookups().await?;

    Ok(inertia::render(
        "admin/Finance",
        props! {
            section => "transaction-categories",
            accounts => Vec::<AdminAccountRow>::new(),
            accountOptions => accounts,
            categoryOptions => categories,
            transactions => Vec::<AdminTransactionRow>::new(),
            schedules => Vec::<AdminScheduleRow>::new(),
            filters => serde_json::json!({}),
        },
    ))
}

pub async fn categories_store(Valid(form): Valid<TransactionCategoryForm>) -> laravel::Result<Redirect> {
    let slug = form.slug.trim().to_lowercase();
    if TransactionCategory::query()
        .filter(TransactionCategory::slug.eq(&slug))
        .first()
        .await?
        .is_some()
    {
        invalid!(slug => "A transaction category with that slug already exists.");
    }

    create!(TransactionCategory {
        id: laravel::str::uuid7().to_string(),
        slug: slug,
        name: form.name,
        icon: form.icon,
        color_token: form.color_token,
        position: form.position,
        is_archived: form.is_archived,
    })
    .await?;

    Ok(Redirect::to("/admin/transaction-categories").with("status", "Transaction category created."))
}

pub async fn categories_update(
    Params(id): Params<String>,
    Valid(form): Valid<TransactionCategoryForm>,
) -> laravel::Result<Redirect> {
    let mut cat = TransactionCategory::query()
        .filter(TransactionCategory::id.eq(&id) & TransactionCategory::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let slug = form.slug.trim().to_lowercase();
    if TransactionCategory::query()
        .filter(TransactionCategory::slug.eq(&slug) & TransactionCategory::id.ne(&id))
        .first()
        .await?
        .is_some()
    {
        invalid!(slug => "A transaction category with that slug already exists.");
    }

    update!(cat {
        slug: slug,
        name: form.name,
        icon: form.icon,
        color_token: form.color_token,
        position: form.position,
        is_archived: form.is_archived,
    })
    .await?;

    Ok(Redirect::to("/admin/transaction-categories").with("status", "Transaction category updated."))
}

pub async fn categories_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut cat = TransactionCategory::query()
        .filter(TransactionCategory::id.eq(&id) & TransactionCategory::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(cat {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/transaction-categories").with("status", "Transaction category deleted."))
}

fn parse_decimal_or_zero(raw: Option<&str>) -> laravel::Result<Decimal> {
    let Some(s) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(Decimal::from(0));
    };
    let Ok(val) = s.parse::<Decimal>() else {
        invalid!(opening_balance => "Enter a valid decimal amount.");
    };
    Ok(val.round(2))
}

fn parse_positive_decimal(raw: &str) -> laravel::Result<Decimal> {
    let Ok(val) = raw.trim().parse::<Decimal>() else {
        invalid!(amount => "Enter a valid decimal amount.");
    };
    if val <= Decimal::from(0) {
        invalid!(amount => "Amount must be greater than zero.");
    }
    Ok(val.round(2))
}

#[allow(dead_code)]
const _: Option<Timestamp> = None;

use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{
    Account, Category, IndependenciaCard, Item, LanguageLine, Locale, MtgCard, Schedule, Transaction, User,
    WarframeAccount, YugiohCard,
};
use crate::services::budget::{decimal_to_f64, monthly_summary};

pub async fn show() -> laravel::Result<Page> {
    let today = laravel::time::today();
    let ym = laravel::now().format("%Y-%m");
    let budget = monthly_summary(&ym, false).await?;

    let accounts_count = Account::query().filter(Account::deleted_at.is_null()).count().await?;
    let transactions_count = Transaction::query()
        .filter(Transaction::deleted_at.is_null())
        .count()
        .await?;
    let schedules_count = Schedule::query()
        .filter(Schedule::deleted_at.is_null() & Schedule::is_active.eq(true))
        .count()
        .await?;
    let due_schedules_count = Schedule::query()
        .filter(Schedule::deleted_at.is_null() & Schedule::is_active.eq(true) & Schedule::next_run_on.le(today))
        .count()
        .await?;

    let items_count = Item::query().filter(Item::deleted_at.is_null()).count().await?;
    let categories_count = Category::query().filter(Category::deleted_at.is_null()).count().await?;
    let mtg_count = MtgCard::query().filter(MtgCard::deleted_at.is_null()).count().await?;
    let yugioh_count = YugiohCard::query()
        .filter(YugiohCard::deleted_at.is_null())
        .count()
        .await?;
    let independencia_count = IndependenciaCard::query()
        .filter(IndependenciaCard::deleted_at.is_null())
        .count()
        .await?;
    let warframe_account = WarframeAccount::query().first().await?;
    let locales_count = Locale::query().filter(Locale::deleted_at.is_null()).count().await?;
    let translations_count = LanguageLine::query().count().await?;
    let users_count = User::query().filter(User::deleted_at.is_null()).count().await?;
    let queued_jobs_count = db::table("jobs").count().await.unwrap_or(0);
    let failed_jobs_count = db::table("failed_jobs").count().await.unwrap_or(0);

    Ok(inertia::render(
        "admin/Dashboard",
        props! {
            metrics => serde_json::json!({
                "yearMonth": ym,
                "monthLabel": budget.month_label,
                "monthlyIncome": decimal_to_f64(&budget.income),
                "monthlySpent": decimal_to_f64(&budget.spent),
                "monthlyNet": decimal_to_f64(&budget.net),
                "accounts": accounts_count,
                "transactions": transactions_count,
                "activeSchedules": schedules_count,
                "dueSchedules": due_schedules_count,
                "items": items_count,
                "categories": categories_count,
                "mtgCards": mtg_count,
                "yugiohCards": yugioh_count,
                "independenciaCards": independencia_count,
                "warframeAccount": warframe_account.as_ref().map(|w| serde_json::json!({
                    "accountName": w.account_name,
                    "masteryRank": w.mastery_rank,
                    "totalItems": w.total_warframes + w.total_weapons + w.total_mods + w.total_relics,
                })),
                "locales": locales_count,
                "translations": translations_count,
                "users": users_count,
                "queuedJobs": queued_jobs_count,
                "failedJobs": failed_jobs_count,
            }),
        },
    ))
}

pub async fn redirect_new_team() -> Redirect {
    Redirect::to("/settings/teams").permanent()
}

pub async fn redirect_legacy_tenant_root(Params(_tenant): Params<String>) -> Redirect {
    Redirect::to("/admin").permanent()
}

pub async fn redirect_legacy_tenant_resource(Params((_tenant, resource)): Params<(String, String)>) -> Redirect {
    let target = match resource.as_str() {
        "budget-page" => "/admin/budget".to_string(),
        "warframe-accounts" => "/admin/warframe".to_string(),
        other => format!("/admin/{other}"),
    };
    Redirect::to(target).permanent()
}

pub async fn redirect_legacy_tenant_subpath(
    Params((_tenant, resource, _record)): Params<(String, String, String)>,
) -> Redirect {
    let target = match resource.as_str() {
        "budget-page" => "/admin/budget".to_string(),
        "warframe-accounts" => "/admin/warframe".to_string(),
        other => format!("/admin/{other}"),
    };
    Redirect::to(target).permanent()
}

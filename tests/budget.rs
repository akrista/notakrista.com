use app::actions::post_schedule::post_due_schedules;
use app::models::{BillCadence, Schedule, Transaction, TransactionDirection};
use app::services::budget::public_budget_snapshot;
use laravel::model::create;
use laravel::numeric::Decimal;
use laravel::testing::prelude::*;
use laravel::time::civil::Date;

#[laravel::test]
fn bill_cadence_advances_dates_correctly() {
    let base: Date = "2026-01-31".parse().unwrap();

    assert_eq!(BillCadence::Weekly.advance(base).to_string(), "2026-02-07");
    assert_eq!(BillCadence::Biweekly.advance(base).to_string(), "2026-02-14");
    assert_eq!(BillCadence::Monthly.advance(base).to_string(), "2026-02-28");
    assert_eq!(BillCadence::Bimonthly.advance(base).to_string(), "2026-03-31");
    assert_eq!(BillCadence::Quarterly.advance(base).to_string(), "2026-04-30");
    assert_eq!(BillCadence::Yearly.advance(base).to_string(), "2027-01-31");
    assert_eq!(BillCadence::Once.advance(base), base);
}

#[laravel::test]
async fn public_budget_snapshot_and_target_goal_filter_private_records(_app: Application) -> laravel::Result<()> {
    let now = laravel::now();
    let ym = now.format("%Y-%m");
    let tx_date: Date = format!("{ym}-05").parse().unwrap();
    let sched_date: Date = format!("{ym}-15").parse().unwrap();
    let facebank_id = "01976b20-0000-7000-8000-000000000001".to_string();
    let subs_cat_id = Some("01976b10-0000-7000-8000-000000000009".to_string());

    create!(Transaction {
        id: laravel::str::uuid7().to_string(),
        account_id: facebank_id.clone(),
        category_id: subs_cat_id.clone(),
        memo: None,
        payee_name: Some("Public Expense".to_string()),
        amount: "50.00".parse::<Decimal>().unwrap(),
        direction: TransactionDirection::Outflow,
        occurred_on: tx_date,
        posted_at: Some(tx_date),
        is_public: true,
    })
    .await?;

    create!(Transaction {
        id: laravel::str::uuid7().to_string(),
        account_id: facebank_id.clone(),
        category_id: subs_cat_id.clone(),
        memo: None,
        payee_name: Some("Private Expense".to_string()),
        amount: "999.00".parse::<Decimal>().unwrap(),
        direction: TransactionDirection::Outflow,
        occurred_on: tx_date,
        posted_at: Some(tx_date),
        is_public: false,
    })
    .await?;

    create!(Schedule {
        id: laravel::str::uuid7().to_string(),
        account_id: facebank_id.clone(),
        category_id: subs_cat_id.clone(),
        name: "Public Due Schedule".to_string(),
        payee_name: Some("Contabo".to_string()),
        memo: None,
        amount: "120.00".parse::<Decimal>().unwrap(),
        cadence: BillCadence::Monthly,
        direction: TransactionDirection::Outflow,
        next_run_on: sched_date,
        last_run_on: None,
        auto_post: true,
        is_public: true,
        is_active: true,
    })
    .await?;

    create!(Schedule {
        id: laravel::str::uuid7().to_string(),
        account_id: facebank_id,
        category_id: subs_cat_id,
        name: "Private Due Schedule".to_string(),
        payee_name: Some("Private".to_string()),
        memo: None,
        amount: "300.00".parse::<Decimal>().unwrap(),
        cadence: BillCadence::Monthly,
        direction: TransactionDirection::Outflow,
        next_run_on: sched_date,
        last_run_on: None,
        auto_post: true,
        is_public: false,
        is_active: true,
    })
    .await?;

    let (snapshot, channels, target_goal) = public_budget_snapshot(&ym).await?;
    assert_eq!(snapshot.totals.spent, 50.0);
    assert_eq!(target_goal, 170.0);
    assert_eq!(channels.len(), 5);

    Ok(())
}

#[laravel::test]
async fn post_due_schedules_creates_transactions_and_advances_next_run_on(_app: Application) -> laravel::Result<()> {
    let run_date: Date = "2026-12-02".parse().unwrap();

    let dry = post_due_schedules(run_date, true).await?;
    assert_eq!(dry.posted, 14);
    assert_eq!(Transaction::query().count().await?, 0);

    let live = post_due_schedules(run_date, false).await?;
    assert_eq!(live.posted, 14);
    assert_eq!(Transaction::query().count().await?, 14);

    let updated = Schedule::query()
        .find("01976b30-0000-7000-8000-000000000001")
        .await?
        .expect("seeded youtube schedule");
    assert_eq!(updated.last_run_on, Some(run_date));
    assert_eq!(updated.next_run_on.to_string(), "2026-09-18");

    Ok(())
}

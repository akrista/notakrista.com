use laravel::db::{self, AnyTransaction, values};
use laravel::numeric::Decimal;
use laravel::time::civil::Date;

struct DefaultCategory {
    id: &'static str,
    slug: &'static str,
    name: &'static str,
    icon: &'static str,
    color_token: &'static str,
    position: i32,
}

const DEFAULT_CATEGORIES: &[DefaultCategory] = &[
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000001", slug: "payroll", name: "Payroll", icon: "💼", color_token: "accent", position: 1 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000002", slug: "rent", name: "Rent / Mortgage", icon: "🏠", color_token: "red", position: 2 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000003", slug: "utilities", name: "Utilities", icon: "⚡", color_token: "red", position: 3 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000004", slug: "internet", name: "Internet / Phone", icon: "📡", color_token: "red", position: 4 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000005", slug: "insurance", name: "Insurance", icon: "🛡️", color_token: "red", position: 5 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000006", slug: "groceries", name: "Groceries", icon: "🛒", color_token: "yellow", position: 6 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000007", slug: "eating-out", name: "Eating Out", icon: "🍜", color_token: "yellow", position: 7 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000008", slug: "transport", name: "Transport / Fuel", icon: "⛽", color_token: "yellow", position: 8 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000009", slug: "subscriptions", name: "Subscriptions", icon: "🔁", color_token: "yellow", position: 9 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000010", slug: "health", name: "Health / Medical", icon: "🩺", color_token: "blue", position: 10 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000011", slug: "repairs", name: "Repairs / Maintenance", icon: "🛠️", color_token: "blue", position: 11 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000012", slug: "tools", name: "Tools / Equipment", icon: "🧰", color_token: "primary", position: 12 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000013", slug: "earthquake-relief", name: "Earthquake Relief", icon: "🇻🇪", color_token: "primary", position: 13 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000014", slug: "personal", name: "Personal", icon: "🎁", color_token: "muted", position: 14 },
    DefaultCategory { id: "01976b10-0000-7000-8000-000000000015", slug: "other", name: "Other", icon: "🏷️", color_token: "muted", position: 15 },
];

struct DefaultAccount {
    id: &'static str,
    name: &'static str,
    account_type: &'static str,
    currency: &'static str,
    icon: &'static str,
    color_token: &'static str,
    position: i32,
    donation_url: Option<&'static str>,
    donation_address: Option<&'static str>,
    donation_account_number: Option<&'static str>,
    donation_aba: Option<&'static str>,
    donation_swift: Option<&'static str>,
    donation_id_cedula: Option<&'static str>,
    donation_instructions: Option<&'static str>,
    donation_qr_image: Option<&'static str>,
}

const DEFAULT_ACCOUNTS: &[DefaultAccount] = &[
    DefaultAccount {
        id: "01976b20-0000-7000-8000-000000000001",
        name: "Facebank (Puerto Rico)",
        account_type: "bank",
        currency: "USD",
        icon: "🏦",
        color_token: "blue",
        position: 1,
        donation_url: None,
        donation_address: Some("Account: 27040002774\nABA: 021502189\nSWIFT: FILCPR22"),
        donation_account_number: Some("27040002774"),
        donation_aba: Some("021502189"),
        donation_swift: Some("FILCPR22"),
        donation_id_cedula: None,
        donation_instructions: Some("United States bank transfer. PR-based correspondent bank."),
        donation_qr_image: None,
    },
    DefaultAccount {
        id: "01976b20-0000-7000-8000-000000000002",
        name: "Binance",
        account_type: "exchange",
        currency: "USDT",
        icon: "₿",
        color_token: "yellow",
        position: 2,
        donation_url: Some("https://app.binance.com/uni-qr/YXX86CKj"),
        donation_address: Some("https://app.binance.com/uni-qr/YXX86CKj"),
        donation_account_number: None,
        donation_aba: None,
        donation_swift: None,
        donation_id_cedula: None,
        donation_instructions: Some("Scan the QR with the Binance app, or use the Binance Pay ID \"akrista\" or \"39193465\"."),
        donation_qr_image: Some("images/donations/binance-pay-qr.jpg"),
    },
    DefaultAccount {
        id: "01976b20-0000-7000-8000-000000000003",
        name: "PayPal",
        account_type: "wallet",
        currency: "USD",
        icon: "P",
        color_token: "primary",
        position: 3,
        donation_url: Some("https://paypal.me/akristax"),
        donation_address: Some("paypal.me/akristax"),
        donation_account_number: None,
        donation_aba: None,
        donation_swift: None,
        donation_id_cedula: None,
        donation_instructions: Some("Use the Friends & Family option to avoid fees, or Goods & Services for buyer protection."),
        donation_qr_image: None,
    },
    DefaultAccount {
        id: "01976b20-0000-7000-8000-000000000004",
        name: "Bancamiga",
        account_type: "bank",
        currency: "VES",
        icon: "🏦",
        color_token: "accent",
        position: 4,
        donation_url: None,
        donation_address: Some("Account: 01720111511118373305\nID: V-22438686"),
        donation_account_number: Some("01720111511118373305"),
        donation_aba: None,
        donation_swift: None,
        donation_id_cedula: Some("V-22438686"),
        donation_instructions: Some("Cuenta en bolívares. Transferencia o depósito. Pago Móvil disponible al 04142034875, CI: 22438686."),
        donation_qr_image: Some("images/donations/bancamiga-pagomovil-qr.jpg"),
    },
    DefaultAccount {
        id: "01976b20-0000-7000-8000-000000000005",
        name: "BDV",
        account_type: "bank",
        currency: "VES",
        icon: "🏦",
        color_token: "blue",
        position: 5,
        donation_url: None,
        donation_address: Some("Account: 01020107150000144571\nID: V-22438686"),
        donation_account_number: Some("01020107150000144571"),
        donation_aba: None,
        donation_swift: None,
        donation_id_cedula: Some("V-22438686"),
        donation_instructions: Some("Banco de Venezuela, cuenta en bolívares. Pago Móvil disponible al 04142034875, CI: 22438686."),
        donation_qr_image: None,
    },
    DefaultAccount {
        id: "01976b20-0000-7000-8000-000000000006",
        name: "Zinli",
        account_type: "wallet",
        currency: "USD",
        icon: "💳",
        color_token: "primary",
        position: 6,
        donation_url: None,
        donation_address: None,
        donation_account_number: None,
        donation_aba: None,
        donation_swift: None,
        donation_id_cedula: None,
        donation_instructions: None,
        donation_qr_image: None,
    },
    DefaultAccount {
        id: "01976b20-0000-7000-8000-000000000007",
        name: "Cash",
        account_type: "cash",
        currency: "USD",
        icon: "💵",
        color_token: "accent",
        position: 7,
        donation_url: None,
        donation_address: None,
        donation_account_number: None,
        donation_aba: None,
        donation_swift: None,
        donation_id_cedula: None,
        donation_instructions: None,
        donation_qr_image: None,
    },
];

struct DefaultSchedule {
    id: &'static str,
    account_id: &'static str,
    category_id: &'static str,
    name: &'static str,
    payee_name: &'static str,
    amount: &'static str,
    cadence: &'static str,
    direction: &'static str,
    next_run_on: &'static str,
}

const DEFAULT_SCHEDULES: &[DefaultSchedule] = &[
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000001", account_id: "01976b20-0000-7000-8000-000000000001", category_id: "01976b10-0000-7000-8000-000000000009", name: "YouTube Premium Subscription", payee_name: "YouTube", amount: "18.09", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-18" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000002", account_id: "01976b20-0000-7000-8000-000000000001", category_id: "01976b10-0000-7000-8000-000000000009", name: "YouTube Oleg Member Subscription", payee_name: "YouTube", amount: "4.99", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-01" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000003", account_id: "01976b20-0000-7000-8000-000000000001", category_id: "01976b10-0000-7000-8000-000000000015", name: "Facebank Account Maintenance", payee_name: "Facebank", amount: "6.00", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-01" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000004", account_id: "01976b20-0000-7000-8000-000000000001", category_id: "01976b10-0000-7000-8000-000000000010", name: "Psychoanalist Consultation", payee_name: "Psychoanalist", amount: "25.00", cadence: "biweekly", direction: "outflow", next_run_on: "2026-07-20" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000005", account_id: "01976b20-0000-7000-8000-000000000001", category_id: "01976b10-0000-7000-8000-000000000005", name: "Mercantil Seguros Panama Insurance Policy", payee_name: "Mercantil Seguros Panama", amount: "241.13", cadence: "quarterly", direction: "outflow", next_run_on: "2026-10-01" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000006", account_id: "01976b20-0000-7000-8000-000000000001", category_id: "01976b10-0000-7000-8000-000000000001", name: "TBTB Global Job Payment", payee_name: "TBTB Global", amount: "900.00", cadence: "monthly", direction: "inflow", next_run_on: "2026-07-30" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000007", account_id: "01976b20-0000-7000-8000-000000000001", category_id: "01976b10-0000-7000-8000-000000000004", name: "MiOrange Spain Mobile Recharge", payee_name: "MiOrange", amount: "23.29", cadence: "bimonthly", direction: "outflow", next_run_on: "2026-08-01" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000008", account_id: "01976b20-0000-7000-8000-000000000004", category_id: "01976b10-0000-7000-8000-000000000005", name: "Cancer Insurance Policy", payee_name: "Bancamiga", amount: "5.00", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-01" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000009", account_id: "01976b20-0000-7000-8000-000000000004", category_id: "01976b10-0000-7000-8000-000000000004", name: "Wow Catelca Internet Service", payee_name: "Wow Catelca", amount: "30.00", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-16" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000010", account_id: "01976b20-0000-7000-8000-000000000006", category_id: "01976b10-0000-7000-8000-000000000009", name: "Opencode (Anomalyco) Service", payee_name: "Opencode (Anomalyco)", amount: "10.00", cadence: "monthly", direction: "outflow", next_run_on: "2026-07-24" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000011", account_id: "01976b20-0000-7000-8000-000000000006", category_id: "01976b10-0000-7000-8000-000000000015", name: "Zinli Account Maintenance Tax", payee_name: "Zinli", amount: "0.99", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-01" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000012", account_id: "01976b20-0000-7000-8000-000000000006", category_id: "01976b10-0000-7000-8000-000000000009", name: "Contabo VPS Germany Monthly Debt", payee_name: "Contabo", amount: "17.25", cadence: "monthly", direction: "outflow", next_run_on: "2026-07-24" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000013", account_id: "01976b20-0000-7000-8000-000000000004", category_id: "01976b10-0000-7000-8000-000000000004", name: "CANTV Internet Service", payee_name: "CANTV", amount: "20.00", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-18" },
    DefaultSchedule { id: "01976b30-0000-7000-8000-000000000014", account_id: "01976b20-0000-7000-8000-000000000003", category_id: "01976b10-0000-7000-8000-000000000009", name: "GitHub Pro Subscription", payee_name: "GitHub", amount: "4.00", cadence: "monthly", direction: "outflow", next_run_on: "2026-08-01" },
];

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("accounts", |table| {
            table.string("id").length(36).primary();
            table.string("name");
            table.string("type");
            table.string("currency").length(10).default("USD");
            table.decimal("opening_balance", 14, 2).default(0);
            table.string("icon").length(16).nullable();
            table.string("color_token").length(32).nullable();
            table.string("donation_url").nullable();
            table.text("donation_address").nullable();
            table.string("donation_account_number").nullable();
            table.string("donation_aba").nullable();
            table.string("donation_swift").nullable();
            table.string("donation_id_cedula").nullable();
            table.text("donation_instructions").nullable();
            table.string("donation_qr_image").nullable();
            table.text("notes").nullable();
            table.boolean("is_active").default(true);
            table.integer("position").default(0);
            table.timestamps();
            table.soft_deletes();

            table.index(["is_active", "position"]);
        })
        .await?;

    tx.schema()
        .create("transaction_categories", |table| {
            table.string("id").length(36).primary();
            table.string("slug").unique();
            table.string("name");
            table.string("icon").length(16).nullable();
            table.string("color_token").length(32).nullable();
            table.integer("position").default(0);
            table.boolean("is_archived").default(false);
            table.timestamps();
            table.soft_deletes();

            table.index(["is_archived", "position"]);
        })
        .await?;

    tx.schema()
        .create("schedules", |table| {
            table.string("id").length(36).primary();
            table.string("account_id").length(36);
            table.string("category_id").length(36).nullable();
            table.string("name");
            table.string("payee_name").nullable();
            table.text("memo").nullable();
            table.decimal("amount", 14, 2);
            table.string("cadence").length(16);
            table.string("direction").length(16).default("outflow");
            table.date("next_run_on");
            table.date("last_run_on").nullable();
            table.boolean("auto_post").default(true);
            table.boolean("is_public").default(false);
            table.boolean("is_active").default(true);
            table.timestamps();
            table.soft_deletes();

            table
                .foreign(["account_id"])
                .references("accounts", ["id"])
                .cascade_on_delete();
            table
                .foreign(["category_id"])
                .references("transaction_categories", ["id"])
                .null_on_delete();

            table.index(["is_active", "auto_post", "next_run_on"]);
            table.index("next_run_on");
        })
        .await?;

    tx.schema()
        .create("transactions", |table| {
            table.string("id").length(36).primary();
            table.string("account_id").length(36);
            table.string("category_id").length(36).nullable();
            table.text("memo").nullable();
            table.string("payee_name").nullable();
            table.decimal("amount", 14, 2);
            table.string("direction").length(16).default("outflow");
            table.date("occurred_on");
            table.date("posted_at").nullable();
            table.boolean("is_public").default(false);
            table.timestamps();
            table.soft_deletes();

            table
                .foreign(["account_id"])
                .references("accounts", ["id"])
                .cascade_on_delete();
            table
                .foreign(["category_id"])
                .references("transaction_categories", ["id"])
                .null_on_delete();

            table.index("occurred_on");
            table.index(["account_id", "occurred_on"]);
        })
        .await?;

    let now = laravel::now();

    let category_rows: Vec<_> = DEFAULT_CATEGORIES
        .iter()
        .map(|row| {
            values! {
                id: row.id,
                slug: row.slug,
                name: row.name,
                icon: row.icon,
                color_token: row.color_token,
                position: row.position,
                is_archived: false,
                created_at: now.clone(),
                updated_at: now.clone(),
            }
        })
        .collect();
    db::table("transaction_categories").insert_or_ignore(category_rows).await?;

    let account_rows: Vec<_> = DEFAULT_ACCOUNTS
        .iter()
        .map(|row| {
            values! {
                id: row.id,
                name: row.name,
                "type": row.account_type,
                currency: row.currency,
                opening_balance: Decimal::from(0),
                icon: row.icon,
                color_token: row.color_token,
                donation_url: row.donation_url,
                donation_address: row.donation_address,
                donation_account_number: row.donation_account_number,
                donation_aba: row.donation_aba,
                donation_swift: row.donation_swift,
                donation_id_cedula: row.donation_id_cedula,
                donation_instructions: row.donation_instructions,
                donation_qr_image: row.donation_qr_image,
                is_active: true,
                position: row.position,
                created_at: now.clone(),
                updated_at: now.clone(),
            }
        })
        .collect();
    db::table("accounts").insert_or_ignore(account_rows).await?;

    let mut schedule_rows = Vec::with_capacity(DEFAULT_SCHEDULES.len());
    for row in DEFAULT_SCHEDULES {
        let amount: Decimal = row.amount.parse().expect("valid seeded schedule amount");
        let next_run_on: Date = row.next_run_on.parse().expect("valid seeded schedule date");
        schedule_rows.push(values! {
            id: row.id,
            account_id: row.account_id,
            category_id: row.category_id,
            name: row.name,
            payee_name: row.payee_name,
            amount: amount,
            cadence: row.cadence,
            direction: row.direction,
            next_run_on: next_run_on,
            auto_post: true,
            is_public: false,
            is_active: true,
            created_at: now.clone(),
            updated_at: now.clone(),
        });
    }
    db::table("schedules").insert_or_ignore(schedule_rows).await?;

    Ok(())
}

use app::services::todoticket_calculator::{TodoticketStatement, calculate};
use laravel::testing::prelude::*;

#[laravel::test]
fn zero_or_negative_inputs_return_zeroes() {
    let expected = TodoticketStatement {
        retiro_optimo: 0.0,
        comision: 0.0,
        restante: 0.0,
    };

    assert_eq!(calculate(0.0), expected);
    assert_eq!(calculate(-50.0), expected);
}

#[laravel::test]
fn standard_inputs_match_php_calculator() {
    assert_eq!(
        calculate(100.0),
        TodoticketStatement {
            retiro_optimo: 99.40,
            comision: 0.60,
            restante: 0.0,
        }
    );

    assert_eq!(
        calculate(100.25),
        TodoticketStatement {
            retiro_optimo: 99.65,
            comision: 0.60,
            restante: 0.0,
        }
    );

    assert_eq!(
        calculate(10.0),
        TodoticketStatement {
            retiro_optimo: 9.94,
            comision: 0.06,
            restante: 0.0,
        }
    );
}

#[laravel::test]
fn withdrawal_plus_commission_never_exceeds_total_across_hundred_thousand_cents() {
    for cents in 1..=100_000_u32 {
        let total = f64::from(cents) / 100.0;
        let statement = calculate(total);
        let sum = ((statement.retiro_optimo + statement.comision) * 100.0).round() / 100.0;
        assert!(
            sum <= total,
            "exceeded total for {total}: retiro={} comision={}",
            statement.retiro_optimo,
            statement.comision
        );
    }

    let result_84 = calculate(0.84);
    assert_eq!(result_84.restante, 0.01);
    assert!(result_84.retiro_optimo + result_84.comision <= 0.84);
}

#[laravel::test]
async fn api_endpoint_returns_calculated_statement(app: Application) {
    app.get("/api/todoticket/calculate?total=100.25")
        .await
        .assert_ok()
        .assert_json_matches(|json| {
            json.equals("retiroOptimo", 99.65)
                .equals("comision", 0.60)
                .equals("restante", 0.0)
        });
}

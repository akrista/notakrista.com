use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TodoticketStatement {
    pub retiro_optimo: f64,
    pub comision: f64,
    pub restante: f64,
}

pub fn calculate(total: f64) -> TodoticketStatement {
    if !total.is_finite() || total <= 0.0 {
        return TodoticketStatement {
            retiro_optimo: 0.0,
            comision: 0.0,
            restante: 0.0,
        };
    }

    let mut retiro_optimo = ((total / 1.006) * 100.0).floor() / 100.0;
    let max_iterations = 10;

    for _ in 0..max_iterations {
        let comision = round_cents(retiro_optimo * 0.006);
        let restante = round_cents(total - (comision + retiro_optimo));

        if restante <= 0.0 || restante.abs() < 0.001 {
            break;
        }

        let nuevo = retiro_optimo + restante;
        let mut nuevo_redondeado = (nuevo * 100.0).floor() / 100.0;

        if nuevo_redondeado <= retiro_optimo && restante > 0.0 {
            nuevo_redondeado = (nuevo * 100.0).ceil() / 100.0;
        }

        retiro_optimo = nuevo_redondeado;
    }

    let mut comision = round_cents(retiro_optimo * 0.006);
    let mut restante = round_cents(total - (comision + retiro_optimo));

    if round_cents(retiro_optimo + comision) > round_cents(total) {
        retiro_optimo = round_cents(retiro_optimo - 0.01);
        comision = round_cents(retiro_optimo * 0.006);
        restante = round_cents(total - (comision + retiro_optimo));
    }

    if restante <= 0.0 || restante.abs() < 0.001 {
        restante = 0.0;
    }

    TodoticketStatement {
        retiro_optimo: normalize_zero(retiro_optimo),
        comision: normalize_zero(comision),
        restante: normalize_zero(restante),
    }
}

fn round_cents(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

fn normalize_zero(value: f64) -> f64 {
    if value == 0.0 { 0.0 } else { value }
}

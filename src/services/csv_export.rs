use laravel::http::Response;

/// Escapes a single CSV field per RFC 4180 and neutralizes spreadsheet formula prefixes.
pub fn escape_csv_cell(raw: &str) -> String {
    let guarded = if starts_with_formula_trigger(raw) {
        format!("'{raw}")
    } else {
        raw.to_owned()
    };

    if guarded.contains([',', '"', '\n', '\r']) {
        format!("\"{}\"", guarded.replace('"', "\"\""))
    } else {
        guarded
    }
}

fn starts_with_formula_trigger(raw: &str) -> bool {
    let Some(first) = raw.chars().next() else {
        return false;
    };

    match first {
        '=' | '@' | '\t' | '\r' => true,
        '+' | '-' => {
            let rest = &raw[first.len_utf8()..];
            rest.is_empty() || !rest.bytes().all(|b| b.is_ascii_digit() || b == b'.' || b == b',')
        }
        _ => false,
    }
}

pub fn render_csv(headers: &[&str], rows: &[Vec<String>]) -> String {
    let mut out = String::with_capacity((rows.len() + 1) * 96);
    for (idx, header) in headers.iter().enumerate() {
        if idx > 0 {
            out.push(',');
        }
        out.push_str(&escape_csv_cell(header));
    }
    out.push_str("\r\n");

    for row in rows {
        for (idx, cell) in row.iter().enumerate() {
            if idx > 0 {
                out.push(',');
            }
            out.push_str(&escape_csv_cell(cell));
        }
        out.push_str("\r\n");
    }

    out
}

pub fn csv_download_response(filename: &str, headers: &[&str], rows: &[Vec<String>]) -> Response {
    let safe_filename: String = filename
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
        .collect();
    let body = render_csv(headers, rows);

    Response::new(body)
        .with_header("Content-Type", "text/csv; charset=utf-8")
        .with_header(
            "Content-Disposition",
            format!("attachment; filename=\"{safe_filename}\""),
        )
        .with_header("Cache-Control", "no-store, no-cache, must-revalidate")
        .with_header("X-Content-Type-Options", "nosniff")
}

#[cfg(test)]
mod tests {
    use super::{escape_csv_cell, render_csv};

    #[test]
    fn quotes_commas_newlines_and_double_quotes() {
        assert_eq!(escape_csv_cell("plain"), "plain");
        assert_eq!(escape_csv_cell("Smith, Ada"), "\"Smith, Ada\"");
        assert_eq!(escape_csv_cell("15\" MacBook"), "\"15\"\" MacBook\"");
        assert_eq!(escape_csv_cell("line1\nline2"), "\"line1\nline2\"");
    }

    #[test]
    fn neutralizes_formula_injection_without_mangling_signed_numbers() {
        assert_eq!(escape_csv_cell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
        assert_eq!(escape_csv_cell("@SUM(A1:A5)"), "'@SUM(A1:A5)");
        assert_eq!(escape_csv_cell("+40 WPM"), "'+40 WPM");
        assert_eq!(escape_csv_cell("-125.50"), "-125.50");
        assert_eq!(escape_csv_cell("+42.00"), "+42.00");
    }

    #[test]
    fn renders_crlf_rows_with_header() {
        let csv = render_csv(
            &["slug", "name", "amount"],
            &[vec![
                "ergodox-ez".to_owned(),
                "ErgoDox, \"EZ\"".to_owned(),
                "325.00".to_owned(),
            ]],
        );
        assert_eq!(csv, "slug,name,amount\r\nergodox-ez,\"ErgoDox, \"\"EZ\"\"\",325.00\r\n");
    }
}

use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::time::Timestamp;

#[model]
pub struct MtgCard {
    pub id: String,
    #[column("set")]
    pub set_code: String,
    pub number: String,
    pub name: Option<String>,
    pub type_line: Option<String>,
    pub mana_cost: Option<String>,
    pub rarity: Option<String>,
    pub price: Option<Decimal>,
    pub image_url: Option<String>,
    pub scryfall_id: Option<String>,
    #[default]
    pub quantity: i32,
    #[default]
    pub is_sold: bool,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}

impl MtgCard {
    pub fn format_mana_cost_html(mana_cost: Option<&str>) -> Option<String> {
        let raw = mana_cost?.trim();
        if raw.is_empty() || raw == "0" {
            return None;
        }

        let pips = Self::parse_mana_pips(Some(raw));
        if pips.is_empty() {
            return Some(html_escape(raw));
        }

        let mut html = String::from("<div class=\"flex items-center gap-1 inline-flex\">");
        for pip in pips {
            let symbol = pip.to_uppercase();
            let colors = match symbol.as_str() {
                "W" => "background-color: #fffcd5; color: #4a3c10;",
                "U" => "background-color: #c1d7e9; color: #0d2c54;",
                "B" => "background-color: #2b252c; color: #fbfbfb;",
                "R" => "background-color: #f8cbd4; color: #5c0f18;",
                "G" => "background-color: #cae8d5; color: #10381f;",
                _ => "background-color: #d3d3d3; color: #333333;",
            };
            let escaped = html_escape(&symbol);
            html.push_str(&format!(
                "<span style=\"width: 1.25rem; height: 1.25rem; font-size: 0.75rem; border-radius: 9999px; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-family: monospace; border: 1px solid rgba(0,0,0,0.15); line-height: 1; text-transform: uppercase; {colors}\" title=\"{escaped}\">{escaped}</span>"
            ));
        }
        html.push_str("</div>");
        Some(html)
    }

    pub fn parse_mana_pips(mana_cost: Option<&str>) -> Vec<String> {
        let Some(raw) = mana_cost else {
            return Vec::new();
        };
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "0" {
            return Vec::new();
        }

        let mut pips = Vec::new();
        let mut rest = trimmed;
        while let Some(open) = rest.find('{') {
            let after_open = &rest[open + 1..];
            let Some(close) = after_open.find('}') else {
                break;
            };
            let symbol = after_open[..close].trim();
            if !symbol.is_empty() {
                pips.push(symbol.to_uppercase());
            }
            rest = &after_open[close + 1..];
        }

        pips
    }
}

fn html_escape(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#039;")
}

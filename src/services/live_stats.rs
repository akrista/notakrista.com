use std::time::Duration;

use laravel::http::client;
use laravel::prelude::Dates;
use serde::{Deserialize, Serialize};
use serde_json::Value;

const CACHE_KEY: &str = "live_stats_v1";
const CACHE_TTL: Duration = Duration::from_secs(6 * 3600);
const USER_AGENT: &str = "notakrista.com LiveStats/1.0 (info@notakrista.com)";

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LiveStatsSnapshot {
    pub wakatime_total_hours: String,
    pub wakatime_top_language: String,
    pub wakatime_daily_average: String,
    pub github_public_repos: u64,
    pub github_followers: u64,
    pub steam_level: u32,
    pub synced_at: Option<String>,
}

impl LiveStatsSnapshot {
    pub fn baseline() -> Self {
        Self {
            wakatime_total_hours: "4,591 hrs 38 mins".to_string(),
            wakatime_top_language: "SQL (1,188 hrs)".to_string(),
            wakatime_daily_average: "2 hrs 54 mins".to_string(),
            github_public_repos: 152,
            github_followers: 108,
            steam_level: 50,
            synced_at: None,
        }
    }
}

pub async fn current_live_stats() -> LiveStatsSnapshot {
    let env_name = format!("{:?}", laravel::config().app.env).to_lowercase();
    if env_name == "testing" {
        return LiveStatsSnapshot::baseline();
    }

    if let Ok(Some(cached)) = laravel::cache::get::<LiveStatsSnapshot>(CACHE_KEY).await {
        return cached;
    }

    tokio::spawn(async move {
        let _ = sync_live_stats().await;
    });

    LiveStatsSnapshot::baseline()
}

pub async fn sync_live_stats() -> laravel::Result<LiveStatsSnapshot> {
    let mut snapshot = LiveStatsSnapshot::baseline();

    if let Ok(res) = client::get("https://wakatime.com/api/v1/users/@akrista/stats/all_time")
        .header("User-Agent", USER_AGENT)
        .accept_json()
        .timeout(Duration::from_secs(10))
        .await
        && res.successful()
        && let Ok(payload) = res.json::<Value>()
        && let Some(data) = payload.get("data")
    {
        if let Some(total) = data
            .get("human_readable_total_including_other_language")
            .and_then(Value::as_str)
            .filter(|val| !val.trim().is_empty())
        {
            snapshot.wakatime_total_hours = total.to_string();
        }

        if let Some(avg) = data
            .get("human_readable_daily_average_including_other_language")
            .and_then(Value::as_str)
            .filter(|val| !val.trim().is_empty())
        {
            snapshot.wakatime_daily_average = avg.to_string();
        }

        if let Some(top_lang) = data.get("languages").and_then(Value::as_array).and_then(|langs| {
            langs
                .iter()
                .find(|item| item.get("name").and_then(Value::as_str) != Some("Other"))
        }) && let Some(name) = top_lang.get("name").and_then(Value::as_str)
        {
            let hours_only = top_lang
                .get("text")
                .and_then(Value::as_str)
                .and_then(|txt| txt.split(" mins").next())
                .and_then(|txt| txt.split(" hrs").next())
                .map(|hrs| format!("{hrs} hrs"));

            snapshot.wakatime_top_language = match hours_only {
                Some(hrs) => format!("{name} ({hrs})"),
                None => name.to_string(),
            };
        }
    }

    if let Ok(res) = client::get("https://api.github.com/users/akrista")
        .header("User-Agent", USER_AGENT)
        .accept_json()
        .timeout(Duration::from_secs(10))
        .await
        && res.successful()
        && let Ok(payload) = res.json::<Value>()
    {
        if let Some(repos) = payload.get("public_repos").and_then(Value::as_u64) {
            snapshot.github_public_repos = repos;
        }
        if let Some(followers) = payload.get("followers").and_then(Value::as_u64) {
            snapshot.github_followers = followers;
        }
    }

    if let Ok(res) = client::get("https://steamcommunity.com/id/akrista")
        .header("User-Agent", USER_AGENT)
        .timeout(Duration::from_secs(10))
        .await
        && res.successful()
    {
        let html = String::from_utf8_lossy(res.bytes());
        if let Some(level) = parse_steam_level(&html) {
            snapshot.steam_level = level;
        }
    }

    snapshot.synced_at = Some(laravel::now().format("%Y-%m-%d %H:%M UTC"));
    laravel::cache::put(CACHE_KEY, &snapshot, CACHE_TTL).await?;

    Ok(snapshot)
}

pub fn parse_steam_level(html: &str) -> Option<u32> {
    let marker = "friendPlayerLevelNum\">";
    let start = html.find(marker)? + marker.len();
    let digits: String = html[start..].chars().take_while(|ch| ch.is_ascii_digit()).collect();
    digits.parse::<u32>().ok()
}

#[cfg(test)]
mod tests {
    use super::{LiveStatsSnapshot, parse_steam_level};

    #[test]
    fn parses_primary_steam_level_from_profile_markup() {
        let sample = r#"<div class="friendPlayerLevel"><span class="friendPlayerLevelNum">50</span></div><span class="friendPlayerLevelNum">153</span>"#;
        assert_eq!(parse_steam_level(sample), Some(50));
        assert_eq!(parse_steam_level("<div>no level</div>"), None);
    }

    #[test]
    fn baseline_stats_have_non_empty_verified_defaults() {
        let base = LiveStatsSnapshot::baseline();
        assert_eq!(base.steam_level, 50);
        assert!(base.github_public_repos >= 150);
        assert!(base.wakatime_total_hours.contains("hrs"));
    }
}

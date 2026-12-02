use hmac::{Hmac, KeyInit, Mac};
use qrcode::QrCode;
use qrcode::render::svg;
use rand::RngExt;
use sha1::Sha1;

type HmacSha1 = Hmac<Sha1>;

const BASE32_ALPHABET: &[u8; 32] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const RECOVERY_ALPHABET: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

pub fn generate_totp_secret() -> String {
    let mut rng = rand::rng();
    let mut bytes = [0_u8; 20];
    rng.fill(&mut bytes);
    base32_encode(&bytes)
}

pub fn generate_recovery_codes(count: usize) -> Vec<String> {
    let mut rng = rand::rng();
    let mut codes = Vec::with_capacity(count);
    for _ in 0..count {
        let mut part_a = String::with_capacity(5);
        let mut part_b = String::with_capacity(5);
        for _ in 0..5 {
            let idx_a = rng.random_range(0..RECOVERY_ALPHABET.len());
            let idx_b = rng.random_range(0..RECOVERY_ALPHABET.len());
            part_a.push(RECOVERY_ALPHABET[idx_a] as char);
            part_b.push(RECOVERY_ALPHABET[idx_b] as char);
        }
        codes.push(format!("{part_a}-{part_b}"));
    }
    codes
}

pub fn build_otpauth_uri(issuer: &str, account_email: &str, secret_base32: &str) -> String {
    let enc_issuer = url_encode_component(issuer);
    let enc_account = url_encode_component(account_email);
    format!(
        "otpauth://totp/{enc_issuer}:{enc_account}?secret={secret_base32}&issuer={enc_issuer}&algorithm=SHA1&digits=6&period=30"
    )
}

pub fn build_qr_svg(otpauth_uri: &str) -> Option<String> {
    let code = QrCode::new(otpauth_uri.as_bytes()).ok()?;
    let rendered = code
        .render::<svg::Color<'_>>()
        .min_dimensions(220, 220)
        .dark_color(svg::Color("#1d2021"))
        .light_color(svg::Color("#ffffff"))
        .build();
    Some(rendered)
}

pub fn totp_code_at(secret_base32: &str, unix_seconds: u64) -> Option<String> {
    let secret = base32_decode(secret_base32)?;
    if secret.is_empty() {
        return None;
    }

    let counter = unix_seconds / 30;
    let counter_bytes = counter.to_be_bytes();

    let mut mac = HmacSha1::new_from_slice(&secret).ok()?;
    mac.update(&counter_bytes);
    let result = mac.finalize().into_bytes();

    let offset = (result[19] & 0x0f) as usize;
    let binary = ((u32::from(result[offset] & 0x7f)) << 24)
        | ((u32::from(result[offset + 1])) << 16)
        | ((u32::from(result[offset + 2])) << 8)
        | u32::from(result[offset + 3]);

    let otp = binary % 1_000_000;
    Some(format!("{otp:06}"))
}

pub fn verify_totp_code(secret_base32: &str, submitted_code: &str, unix_seconds: u64) -> bool {
    let cleaned: String = submitted_code
        .chars()
        .filter(|c| !c.is_whitespace() && *c != '-')
        .collect();
    if cleaned.len() != 6 || !cleaned.chars().all(|c| c.is_ascii_digit()) {
        return false;
    }

    for delta in [-1_i64, 0, 1] {
        let shifted = if delta < 0 {
            unix_seconds.saturating_sub(30)
        } else if delta > 0 {
            unix_seconds.saturating_add(30)
        } else {
            unix_seconds
        };

        if let Some(expected) = totp_code_at(secret_base32, shifted)
            && constant_time_eq(expected.as_bytes(), cleaned.as_bytes())
        {
            return true;
        }
    }

    false
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0_u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn base32_encode(data: &[u8]) -> String {
    let mut out = String::with_capacity((data.len() * 8).div_ceil(5));
    let mut buffer = 0_u32;
    let mut bits_left = 0_u32;

    for &byte in data {
        buffer = (buffer << 8) | u32::from(byte);
        bits_left += 8;
        while bits_left >= 5 {
            bits_left -= 5;
            let idx = ((buffer >> bits_left) & 0x1f) as usize;
            out.push(BASE32_ALPHABET[idx] as char);
        }
    }

    if bits_left > 0 {
        let idx = ((buffer << (5 - bits_left)) & 0x1f) as usize;
        out.push(BASE32_ALPHABET[idx] as char);
    }

    out
}

pub fn base32_decode(encoded: &str) -> Option<Vec<u8>> {
    let mut buffer = 0_u32;
    let mut bits_left = 0_u32;
    let mut out = Vec::new();

    for ch in encoded.chars() {
        if ch == '=' || ch.is_whitespace() || ch == '-' {
            continue;
        }
        let val = match ch.to_ascii_uppercase() {
            'A'..='Z' => (ch.to_ascii_uppercase() as u8 - b'A') as u32,
            '2'..='7' => (ch as u8 - b'2' + 26) as u32,
            _ => return None,
        };
        buffer = (buffer << 5) | val;
        bits_left += 5;
        if bits_left >= 8 {
            bits_left -= 8;
            out.push(((buffer >> bits_left) & 0xff) as u8);
        }
    }

    Some(out)
}

fn url_encode_component(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for byte in input.bytes() {
        if byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.' | b'~') {
            out.push(byte as char);
        } else {
            out.push_str(&format!("%{byte:02X}"));
        }
    }
    out
}

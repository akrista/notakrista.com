use aes::Aes128;
use cbc::cipher::{
    BlockModeDecrypt, BlockModeEncrypt, KeyIvInit,
    block_padding::{NoPadding, Pkcs7},
};
use serde_json::{Map, Value};

type Aes128CbcDec = cbc::Decryptor<Aes128>;
type Aes128CbcEnc = cbc::Encryptor<Aes128>;

pub const ALECAFRAME_KEY: &[u8; 16] = b"LEO-ALEC\tEO-ALEC";
pub const ALECAFRAME_IV: &[u8; 16] = b"12FGB36-LE3-q=9\0";

/// Decrypts an AlecaFrame `lastData.dat` payload in-memory and normalizes nested `InventoryJson`.
pub fn parse_alecaframe_bytes(raw: &[u8]) -> Option<Map<String, Value>> {
    if raw.is_empty() {
        return None;
    }

    let decrypted = Aes128CbcDec::new(ALECAFRAME_KEY.into(), ALECAFRAME_IV.into())
        .decrypt_padded_vec::<Pkcs7>(raw)
        .or_else(|_| {
            Aes128CbcDec::new(ALECAFRAME_KEY.into(), ALECAFRAME_IV.into()).decrypt_padded_vec::<NoPadding>(raw)
        })
        .ok()?;

    let raw_str = String::from_utf8_lossy(&decrypted);
    let cleaned: String = raw_str
        .chars()
        .filter(|ch| {
            let code = *ch as u32;
            !(code <= 0x1F || (0x7F..=0x9F).contains(&code))
        })
        .collect();

    let mut data: Map<String, Value> = serde_json::from_str(cleaned.trim()).ok()?;

    if let Some(Value::String(inner_json)) = data.get("InventoryJson").cloned()
        && let Ok(inner_map) = serde_json::from_str::<Map<String, Value>>(&inner_json)
    {
        data.remove("InventoryJson");
        for (key, value) in inner_map {
            data.insert(key, value);
        }
    }

    Some(data)
}

/// Encrypts a JSON string with the AlecaFrame AES-128-CBC key and IV (used by tests and fixtures).
pub fn encrypt_alecaframe_json(plaintext_json: &str) -> Vec<u8> {
    Aes128CbcEnc::new(ALECAFRAME_KEY.into(), ALECAFRAME_IV.into())
        .encrypt_padded_vec::<Pkcs7>(plaintext_json.as_bytes())
}

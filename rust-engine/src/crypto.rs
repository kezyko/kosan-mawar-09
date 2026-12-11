//! Anti-spoiler stream cipher, integrity MAC, passcode hashing, and save sealing.
//! Zero external dependencies so WASM compiles fast and stays tiny.

const MAGIC: [u8; 4] = *b"KM09";
const VERSION: u8 = 1;

/// Obfuscated internal key derivation (assembled at runtime so no plain ASCII key sits in binary).
fn master_key() -> [u64; 4] {
    let a = 0x9E37_79B9_7F4A_7C15u64 ^ 0x4B4F_5341_4E5F_3039u64;
    let b = 0xBF58_476D_1CE4_E5B9u64 ^ 0x4D41_5741_525F_4B4Du64;
    let c = 0x94D0_49BB_1331_11EBu64 ^ 0x4B41_4D41_525F_3039u64;
    let d = 0xD1B5_4A32_D192_ED03u64 ^ 0x4155_5F48_4F52_4F52u64;
    [a, b, c, d]
}

#[inline]
fn splitmix64(state: &mut u64) -> u64 {
    *state = state.wrapping_add(0x9E37_79B9_7F4A_7C15);
    let mut z = *state;
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^ (z >> 31)
}

fn keystream_xor(data: &[u8], nonce: u64, domain: u64) -> Vec<u8> {
    let k = master_key();
    let mut s0 = k[0] ^ nonce.rotate_left(13) ^ domain;
    let mut s1 = k[1] ^ nonce.wrapping_mul(0x9E37_79B9_7F4A_7C15);
    let mut out = Vec::with_capacity(data.len());

    let mut idx = 0;
    while idx < data.len() {
        let block = splitmix64(&mut s0) ^ splitmix64(&mut s1).rotate_left(17) ^ k[(idx >> 3) & 3];
        let bytes = block.to_le_bytes();
        for b in bytes {
            if idx >= data.len() {
                break;
            }
            out.push(data[idx] ^ b);
            idx += 1;
        }
    }
    out
}

/// 64-bit keyed FNV-1a + avalanche MAC.
fn compute_mac(nonce: u64, domain: u64, ciphertext: &[u8]) -> u64 {
    let k = master_key();
    let mut h = 0xCBF2_9CE4_8422_2325u64 ^ k[2] ^ nonce ^ domain;
    for &b in ciphertext {
        h ^= b as u64;
        h = h.wrapping_mul(0x0000_0100_0000_01B3);
    }
    h ^= k[3];
    h ^= h >> 33;
    h = h.wrapping_mul(0xFF51_AFD7_ED55_8CCDu64);
    h ^= h >> 33;
    h = h.wrapping_mul(0xC4CE_B9FE_1A85_EC53u64);
    h ^ (h >> 33)
}

pub fn encrypt_story_blob(plaintext: &[u8], nonce: u64) -> Vec<u8> {
    let domain = 0x5354_4F52_595F_5631u64;
    let ct = keystream_xor(plaintext, nonce, domain);
    let mac = compute_mac(nonce, domain, &ct);

    let mut out = Vec::with_capacity(4 + 1 + 8 + 8 + ct.len());
    out.extend_from_slice(&MAGIC);
    out.push(VERSION);
    out.extend_from_slice(&nonce.to_le_bytes());
    out.extend_from_slice(&mac.to_le_bytes());
    out.extend_from_slice(&ct);
    out
}

pub fn decrypt_story_blob(blob: &[u8]) -> Result<Vec<u8>, &'static str> {
    if blob.len() < 21 {
        return Err("Encrypted story blob too short");
    }
    if blob[0..4] != MAGIC {
        return Err("Invalid story container magic");
    }
    if blob[4] != VERSION {
        return Err("Unsupported story container version");
    }
    let nonce = u64::from_le_bytes(blob[5..13].try_into().map_err(|_| "Bad nonce")?);
    let expected_mac = u64::from_le_bytes(blob[13..21].try_into().map_err(|_| "Bad mac")?);
    let ct = &blob[21..];
    let domain = 0x5354_4F52_595F_5631u64;
    let actual_mac = compute_mac(nonce, domain, ct);
    if actual_mac != expected_mac {
        return Err("Story integrity check failed");
    }
    Ok(keystream_xor(ct, nonce, domain))
}

/// Constant-time-ish salted hash for passcode verification inside WASM.
pub fn hash_passcode(scope: &str, input: &str) -> String {
    let k = master_key();
    let mut h1 = 0xCBF2_9CE4_8422_2325u64 ^ k[0];
    let mut h2 = 0x8422_2325_CBF2_9CE4u64 ^ k[1];

    for b in scope.bytes().chain([0x3Au8]).chain(input.trim().bytes()) {
        h1 ^= b as u64;
        h1 = h1.wrapping_mul(0x0000_0100_0000_01B3);
        h2 = h2.wrapping_add((b as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15));
        h2 = h2.rotate_left(11) ^ h1;
    }

    let mut s1 = h1;
    let mut s2 = h2;
    let out1 = splitmix64(&mut s1);
    let out2 = splitmix64(&mut s2);
    format!("{:016x}{:016x}", out1, out2)
}

pub fn seal_save_token(plaintext: &[u8]) -> String {
    let domain = 0x5341_5645_5F56_3130u64;
    // Deterministic nonce derived from content length + checksum
    let mut nonce = (plaintext.len() as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15);
    for &b in plaintext {
        nonce = nonce.rotate_left(5) ^ (b as u64);
    }
    let ct = keystream_xor(plaintext, nonce, domain);
    let mac = compute_mac(nonce, domain, &ct);

    let mut raw = Vec::with_capacity(16 + ct.len());
    raw.extend_from_slice(&nonce.to_le_bytes());
    raw.extend_from_slice(&mac.to_le_bytes());
    raw.extend_from_slice(&ct);
    hex_encode(&raw)
}

pub fn unseal_save_token(token: &str) -> Result<Vec<u8>, &'static str> {
    let raw = hex_decode(token.trim())?;
    if raw.len() < 16 {
        return Err("Save token too short");
    }
    let nonce = u64::from_le_bytes(raw[0..8].try_into().map_err(|_| "Bad save nonce")?);
    let expected_mac = u64::from_le_bytes(raw[8..16].try_into().map_err(|_| "Bad save mac")?);
    let ct = &raw[16..];
    let domain = 0x5341_5645_5F56_3130u64;
    if compute_mac(nonce, domain, ct) != expected_mac {
        return Err("Save token corrupted or tampered");
    }
    Ok(keystream_xor(ct, nonce, domain))
}

fn hex_encode(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut s = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        s.push(HEX[(b >> 4) as usize] as char);
        s.push(HEX[(b & 0x0f) as usize] as char);
    }
    s
}

fn hex_decode(s: &str) -> Result<Vec<u8>, &'static str> {
    let bytes = s.as_bytes();
    if bytes.len() % 2 != 0 {
        return Err("Odd hex length");
    }
    let mut out = Vec::with_capacity(bytes.len() / 2);
    let mut i = 0;
    while i < bytes.len() {
        let hi = from_hex_digit(bytes[i])?;
        let lo = from_hex_digit(bytes[i + 1])?;
        out.push((hi << 4) | lo);
        i += 2;
    }
    Ok(out)
}

fn from_hex_digit(b: u8) -> Result<u8, &'static str> {
    match b {
        b'0'..=b'9' => Ok(b - b'0'),
        b'a'..=b'f' => Ok(b - b'a' + 10),
        b'A'..=b'F' => Ok(b - b'A' + 10),
        _ => Err("Invalid hex digit"),
    }
}

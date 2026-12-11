//! CLI tool to validate and encrypt story.json into anti-spoiler story.enc binary.
//! Usage: cargo run --bin encrypt_story -- <input.json> <output.enc>

use kosan_engine::crypto::{decrypt_story_blob, encrypt_story_blob};
use kosan_engine::json::parse_json;
use std::env;
use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() < 3 {
        eprintln!("Usage: encrypt_story <input.json> <output.enc>");
        std::process::exit(1);
    }

    let input_path = &args[1];
    let output_path = &args[2];

    let raw = fs::read_to_string(input_path).unwrap_or_else(|e| {
        eprintln!("Failed to read {}: {}", input_path, e);
        std::process::exit(1);
    });

    // Validate JSON syntax before encrypting
    if let Err(e) = parse_json(&raw) {
        eprintln!("Invalid JSON in {}: {}", input_path, e);
        std::process::exit(1);
    }

    let nonce = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos() as u64)
        .unwrap_or(0x0909_2026_0000_0009);

    let encrypted = encrypt_story_blob(raw.as_bytes(), nonce);

    // Self-verify roundtrip
    let roundtrip = decrypt_story_blob(&encrypted).expect("Encryption self-test failed");
    assert_eq!(roundtrip.as_slice(), raw.as_bytes(), "Roundtrip mismatch");

    if let Some(parent) = Path::new(output_path).parent() {
        fs::create_dir_all(parent).expect("Failed to create output directory");
    }
    fs::write(output_path, &encrypted).unwrap_or_else(|e| {
        eprintln!("Failed to write {}: {}", output_path, e);
        std::process::exit(1);
    });

    println!(
        "Encrypted {} ({} bytes) -> {} ({} bytes) [KM09 v1 verified]",
        input_path,
        raw.len(),
        output_path,
        encrypted.len()
    );
}

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decrypt, encrypt } from "@/lib/encrypt";

// Fixed fake key for tests only (64 hex chars = 32 bytes). Not a real secret.
const FAKE_KEY = "0123456789abcdef".repeat(4);
const KEY_ENV = "TOKEN_ENCRYPTION_KEY";

let original: string | undefined;

beforeEach(() => {
  original = process.env[KEY_ENV];
  process.env[KEY_ENV] = FAKE_KEY;
});

afterEach(() => {
  if (original === undefined) delete process.env[KEY_ENV];
  else process.env[KEY_ENV] = original;
});

describe("encrypt / decrypt", () => {
  it("round-trips ASCII text", () => {
    expect(decrypt(encrypt("shpat_example_token_123"))).toBe("shpat_example_token_123");
  });

  it("round-trips unicode text and the empty string", () => {
    const text = "héllo wörld 日本語 🔐";
    expect(decrypt(encrypt(text))).toBe(text);
    expect(decrypt(encrypt(""))).toBe("");
  });

  it("gives different output for the same plaintext", () => {
    expect(encrypt("same")).not.toBe(encrypt("same"));
  });

  it("returns iv:authTag:ciphertext as three hex segments", () => {
    const parts = encrypt("abc").split(":");
    expect(parts).toHaveLength(3);
    for (const p of parts) expect(p).toMatch(/^[0-9a-f]+$/);
    expect(parts[0]).toHaveLength(24); // 12 byte IV
    expect(parts[1]).toHaveLength(32); // 16 byte auth tag
  });

  it("throws when the key is missing", () => {
    const token = encrypt("abc");
    delete process.env[KEY_ENV];
    expect(() => encrypt("abc")).toThrow(/TOKEN_ENCRYPTION_KEY must be/);
    expect(() => decrypt(token)).toThrow(/TOKEN_ENCRYPTION_KEY must be/);
  });

  it("throws when the key is the wrong length", () => {
    process.env[KEY_ENV] = "abcd";
    expect(() => encrypt("abc")).toThrow(/TOKEN_ENCRYPTION_KEY must be/);
  });

  it("throws on tampered ciphertext", () => {
    const [iv, tag, data] = encrypt("secret value").split(":") as [string, string, string];
    const flipped = (data[0] === "0" ? "1" : "0") + data.slice(1);
    expect(() => decrypt(`${iv}:${tag}:${flipped}`)).toThrow();
  });

  it("throws on a tampered auth tag", () => {
    const [iv, tag, data] = encrypt("secret value").split(":") as [string, string, string];
    const badTag = (tag[0] === "0" ? "1" : "0") + tag.slice(1);
    expect(() => decrypt(`${iv}:${badTag}:${data}`)).toThrow();
  });

  it("throws on a two-part string", () => {
    expect(() => decrypt("abc:def")).toThrow("Invalid ciphertext format");
  });

  it("throws when decrypting with a different key", () => {
    const token = encrypt("abc");
    process.env[KEY_ENV] = "f".repeat(64);
    expect(() => decrypt(token)).toThrow();
  });
});

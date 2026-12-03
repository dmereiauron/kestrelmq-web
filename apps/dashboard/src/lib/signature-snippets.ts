export type SnippetLanguage = "node" | "python" | "go";

export interface SignedRequest {
  headers: Record<string, string>;
  rawBody: string;
  rawBodyRedacted: boolean;
}

export const SNIPPET_LANGUAGES: { value: SnippetLanguage; label: string }[] = [
  { value: "node", label: "Node.js" },
  { value: "python", label: "Python" },
  { value: "go", label: "Go" },
];

/** A JSON string literal is also a valid JavaScript, Python and Go string literal. */
const lit = (value: string) => JSON.stringify(value);

export function buildVerificationSnippet(
  language: SnippetLanguage,
  { headers, rawBody }: SignedRequest
): string {
  const signature = lit(headers["x-kestrelmq-signature"] ?? "");
  const timestamp = lit(headers["x-kestrelmq-timestamp"] ?? "");
  const body = lit(rawBody);

  switch (language) {
    case "node":
      return `const { createHmac, timingSafeEqual } = require("node:crypto");

const secret = process.env.KESTRELMQ_WEBHOOK_SECRET;
const signature = ${signature}; // x-kestrelmq-signature
const timestamp = ${timestamp}; // x-kestrelmq-timestamp
const rawBody = ${body};

const expected = Buffer.from(
  "v1=" + createHmac("sha256", secret).update(timestamp + "." + rawBody).digest("hex")
);
// Several comma-separated entries are sent while a secret is being rotated.
const valid = signature.split(",").some((part) => {
  const given = Buffer.from(part.trim());
  return given.length === expected.length && timingSafeEqual(given, expected);
});
// In your receiver, also reject timestamps older than 300 seconds.
console.log(valid);
`;
    case "python":
      return `import hashlib
import hmac
import os

secret = os.environ["KESTRELMQ_WEBHOOK_SECRET"]
signature = ${signature}  # x-kestrelmq-signature
timestamp = ${timestamp}  # x-kestrelmq-timestamp
raw_body = ${body}

expected = "v1=" + hmac.new(
    secret.encode(), f"{timestamp}.{raw_body}".encode(), hashlib.sha256
).hexdigest()
# Several comma-separated entries are sent while a secret is being rotated.
valid = any(hmac.compare_digest(part.strip(), expected) for part in signature.split(","))
# In your receiver, also reject timestamps older than 300 seconds.
print(valid)
`;
    case "go":
      return `package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
	"strings"
)

func main() {
	secret := os.Getenv("KESTRELMQ_WEBHOOK_SECRET")
	signature := ${signature} // x-kestrelmq-signature
	timestamp := ${timestamp} // x-kestrelmq-timestamp
	rawBody := ${body}

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(timestamp + "." + rawBody))
	expected := []byte("v1=" + hex.EncodeToString(mac.Sum(nil)))

	// Several comma-separated entries are sent while a secret is being rotated.
	valid := false
	for _, part := range strings.Split(signature, ",") {
		if hmac.Equal([]byte(strings.TrimSpace(part)), expected) {
			valid = true
		}
	}
	// In your receiver, also reject timestamps older than 300 seconds.
	fmt.Println(valid)
}
`;
  }
}

export function id() {
  return crypto.randomUUID();
}

const crypto = await import("node:crypto");

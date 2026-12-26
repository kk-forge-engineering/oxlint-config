let crypto = await import("node:crypto");
export const id = crypto.randomUUID();
crypto = { randomUUID: () => "fixed" };
export const fixed = crypto.randomUUID();

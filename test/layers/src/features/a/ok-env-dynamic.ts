export const { argv } = await import("node:process");
export const hash = (await import("node:crypto")).createHash;
export const args = import("node:process").then(({ argv }) => argv);
export const createHash = (await import("node:crypto")).default.createHash;
let crypto = await import("node:crypto");
crypto = { randomUUID: () => "fixed" };
export const fixed = crypto.randomUUID();

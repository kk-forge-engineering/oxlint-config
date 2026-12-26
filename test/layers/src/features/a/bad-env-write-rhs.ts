let p = await import("node:process");
p = { env: p.env };
export const config = p.env;

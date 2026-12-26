let p = await import("node:process");
export function replace() {
  p = { env: {} };
}
export const config = p.env;

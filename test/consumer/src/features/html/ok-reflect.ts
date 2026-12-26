/** Sets the node's title through the global `Reflect.set`, a key that writes no HTML. */
export const title = (node: HTMLElement, text: string) => Reflect.set(node, "title", text);

/** Writes literal property names because only Solid interprets the `prop:` prefix. */
export function setProperties(node: HTMLElement, text: string) {
  Reflect.set(node, "prop:innerHTML", text);
  Reflect.set(node, "prop:outerHTML", text);
}

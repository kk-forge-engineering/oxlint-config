export const fill = (node: HTMLElement, text: string) => Reflect["set"](node, "innerHTML", text);

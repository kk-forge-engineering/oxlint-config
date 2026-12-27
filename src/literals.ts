// The strings a node holds as written, for the rules that match a name exactly and never one an expression computes.
import type { ESTree } from "@oxlint/plugins";
import type { Expression } from "oxc-parser";

/** Returns the string a string literal, or a template literal without an expression, holds, or undefined. */
export function stringOf(node: ESTree.Node | Expression | null | undefined): string | undefined {
  if (node?.type === "Literal") {
    return typeof node.value === "string" ? node.value : undefined;
  }
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? undefined;
  }
  return undefined;
}

/**
 * Returns the key an object property names as written, as `fetch` in `{ fetch }`, `{ "fetch": f }` or
 * `{ ["fetch"]: f }`, or undefined for a key an expression computes and for a spread or a rest element.
 */
export function keyName(property: ESTree.Node): string | undefined {
  if (property.type !== "Property") {
    return undefined;
  }
  if (!property.computed && property.key.type === "Identifier") {
    return property.key.name;
  }
  return stringOf(property.key);
}

/** Returns the member a member expression reads by name: `x.name`, `x["name"]` or `` x[`name`] ``, or undefined. */
export function memberName(node: ESTree.MemberExpression): string | undefined {
  if (!node.computed) {
    return node.property.type === "Identifier" ? node.property.name : undefined;
  }
  return stringOf(node.property);
}

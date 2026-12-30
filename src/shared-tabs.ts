import type { Context, CreateRule } from "@oxlint/plugins";

import { stringOf } from "./literals.js";

const rule: CreateRule = {
  meta: {
    type: "problem",
    docs: { description: "Keeps tab lists in shared UI so they share keyboard and focus handling" },
  },
  create(context: Context) {
    return {
      JSXOpeningElement(element) {
        const { name, attributes } = element;
        if (name.type !== "JSXIdentifier" || !/^[a-z]/.test(name.name)) {
          return;
        }
        // A later spread can replace the role.
        const role = attributes.findLast(
          (attribute) => attribute.type === "JSXSpreadAttribute" || attribute.name.name === "role",
        );
        if (role?.type !== "JSXAttribute") {
          return;
        }
        const { value } = role;
        if (
          stringOf(value?.type === "JSXExpressionContainer" ? value.expression : value) ===
          "tablist"
        ) {
          context.report({
            node: role,
            message:
              "Use the tabs component from src/shared/ui so keyboard and focus handling stay in one place.",
          });
        }
      },
    };
  },
};

export default rule;

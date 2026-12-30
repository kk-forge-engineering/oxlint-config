import type { Context, CreateRule, ESTree } from "@oxlint/plugins";

import { stringOf } from "./literals.js";
import { isPresent } from "./places.js";
import { isGlobal } from "./scope.js";
import { aliasTarget } from "./tsconfig.js";

const controls = new Set([
  "@corvu/accordion",
  "@corvu/disclosure",
  "@corvu/tooltip",
  "@ui-sdk/solid",
  ...[
    "accordion",
    "alert-dialog",
    "button",
    "checkbox",
    "combobox",
    "dialog",
    "drawer",
    "field",
    "input",
    "menu",
    "pagination",
    "popover",
    "primitive",
    "radio",
    "segmented-control",
    "select",
    "switch",
    "tabs",
    "textarea",
    "toast",
    "toggle",
    "trigger-menu",
  ].map((name) => `@ui-sdk/solid/${name}`),
]);

/** Reads a bare package name or a `paths` alias to its entry under `node_modules`. */
function controlName(filename: string, name: string): string | undefined {
  if (name.startsWith(".")) {
    return undefined;
  }
  const target = aliasTarget(filename, name, isPresent);
  if (!target) {
    return name;
  }
  const path = target.replaceAll("\\", "/");
  const marker = "/node_modules/";
  const start = path.lastIndexOf(marker);
  if (start >= 0) {
    return path.slice(start + marker.length);
  }
  // A wildcard path can miss every local file. TypeScript then tries the package name.
  return isPresent(target) ? undefined : name;
}

const rule: CreateRule = {
  meta: {
    type: "problem",
    docs: { description: "Keeps UI primitive dependencies in shared controls" },
  },
  create(context: Context) {
    function check(source: ESTree.Node | null) {
      const name = stringOf(source);
      if (!source || !name) {
        return;
      }
      const control = controlName(context.filename, name);
      if (control && controls.has(control)) {
        context.report({
          node: source,
          message: `Use a control from src/shared/ui. Import ${control} only in its shared implementation.`,
        });
      }
    }

    return {
      ImportDeclaration(node) {
        if (
          node.importKind !== "type" &&
          (node.specifiers.length === 0 ||
            node.specifiers.some(
              (item) => item.type !== "ImportSpecifier" || item.importKind !== "type",
            ))
        ) {
          check(node.source);
        }
      },
      ExportNamedDeclaration(node) {
        if (
          node.exportKind !== "type" &&
          (node.specifiers.length === 0 ||
            node.specifiers.some((item) => item.exportKind !== "type"))
        ) {
          check(node.source);
        }
      },
      ExportAllDeclaration(node) {
        if (node.exportKind !== "type") {
          check(node.source);
        }
      },
      ImportExpression(node) {
        check(node.source);
      },
      TSImportEqualsDeclaration(node) {
        if (
          node.importKind !== "type" &&
          node.moduleReference.type === "TSExternalModuleReference"
        ) {
          check(node.moduleReference.expression);
        }
      },
      CallExpression(node) {
        const [argument] = node.arguments;
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "require" &&
          node.arguments.length === 1 &&
          argument &&
          isGlobal(context, node.callee)
        ) {
          check(argument);
        }
      },
    };
  },
};

export default rule;

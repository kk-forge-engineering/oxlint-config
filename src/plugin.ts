// The oxlint JS plugin `kk-forge`. `npm run build` compiles it to dist/plugin.js, which every preset that turns on one
// of its rules loads.
import type { Plugin } from "@oxlint/plugins";

import environment from "./environment.js";
import launcher from "./launcher.js";
import layers from "./layers.js";
import noConditionalMap from "./no-conditional-map.js";
import noHtmlKey from "./no-html-key.js";
import noIndexFiles from "./no-index-files.js";
import noInlineSvg from "./no-inline-svg.js";
import sharedTabs from "./shared-tabs.js";
import uiPrimitives from "./ui-primitives.js";
import wxtEntrypointFolder from "./wxt-entrypoint-folder.js";

const plugin: Plugin = {
  meta: { name: "kk-forge" },
  rules: {
    environment,
    launcher,
    layers,
    "no-conditional-map": noConditionalMap,
    "no-html-key": noHtmlKey,
    "no-index-files": noIndexFiles,
    "no-inline-svg": noInlineSvg,
    "shared-tabs": sharedTabs,
    "ui-primitives": uiPrimitives,
    "wxt-entrypoint-folder": wxtEntrypointFolder,
  },
};

export default plugin;

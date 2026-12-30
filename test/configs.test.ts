import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { portEntities } from "../dist/module-counts.js";
import { layerMessages } from "./layer-messages.ts";

// The test runs oxlint with no flags in fixtures/, whose config only extends
// typescript.json, solid.json and vitest.json, as a consumer's config does.
// So the run also shows that typeAware and denyWarnings reach it through
// extends, and that solid.json finds the plugin from the package's folder.
await test("a config that extends the presets reports each broken rule of the fixture", () => {
  const run = spawnSync("npx", ["oxlint", "--format", "unix"], {
    cwd: new URL("fixtures", import.meta.url),
    encoding: "utf8",
  });
  assert.notEqual(run.status, 0, run.stdout + run.stderr);
  for (const rule of [
    "typescript(ban-ts-comment)",
    "eslint(prefer-const)",
    "typescript(no-explicit-any)",
    "typescript(no-floating-promises)",
    "eslint(no-unmodified-loop-condition)",
    "eslint(no-unexpected-multiline)",
    "eslint(no-extend-native)",
    "eslint(preserve-caught-error)",
    "oxc(misrefactored-assign-op)",
    "unicorn(require-post-message-target-origin)",
    "unicorn(no-accessor-recursion)",
    "unicorn(no-array-fill-with-reference-type)",
    "typescript(no-unsafe-enum-comparison)",
    "import(no-unassigned-import)",
    "typescript(no-unsafe-enum-assignment)",
    "typescript(no-unsafe-argument)",
    "typescript(no-unsafe-call)",
    "typescript(no-unsafe-member-access)",
    "typescript(no-unsafe-return)",
    "typescript(only-throw-error)",
    "typescript(no-unnecessary-type-assertion)",
    "typescript(no-unnecessary-type-conversion)",
    "typescript(no-unnecessary-type-arguments)",
    "typescript(no-unnecessary-type-parameters)",
    "typescript(no-unnecessary-boolean-literal-compare)",
    "typescript(no-unnecessary-template-expression)",
    "typescript(no-extraneous-class)",
    "import(no-named-as-default-member)",
    "vitest(expect-expect)",
    "vitest(valid-expect)",
    "vitest(no-conditional-expect)",
    "vitest(no-standalone-expect)",
    "vitest(require-to-throw-message)",
    "vitest(valid-title)",
    "vitest(require-mock-type-parameters)",
    "typescript(no-unsafe-assignment)",
    "typescript(no-unsafe-type-assertion)",
    "typescript(no-deprecated)",
    "typescript(prefer-promise-reject-errors)",
    "eslint(curly)",
    "eslint(max-lines)",
    "eslint(no-alert)",
    "eslint(no-restricted-properties)",
    "solid(validate-jsx-nesting)",
    "solid(no-unused-signal)",
    "solid(no-accessor-as-prop)",
    "solid(no-unassigned-vars)",
    "jsx-a11y(alt-text)",
  ]) {
    assert.match(run.stdout, new RegExp(rule.replace(/[()]/g, "\\$&")), run.stdout + run.stderr);
  }
  // vitest.json judges test files only, so utils/check.ts, which is no test, gets no vitest report.
  assert.doesNotMatch(run.stdout, /utils\/check\.ts:.*vitest/, run.stdout);
  // Each of these rules reports exactly once in Broken.tsx. solid.json's two label rules read text 4 levels deep,
  // through <Show>: of the two cells and the two labels only the one with no text at all is reported. eqeqeq keeps
  // == null: its report is for == "a", not for == null.
  for (const rule of [
    /jsx-a11y\(control-has-associated-label\)/g,
    /jsx-a11y\(label-has-associated-control\)/g,
    /eslint\(eqeqeq\)/g,
  ]) {
    assert.equal(run.stdout.match(rule)?.length, 1, run.stdout);
  }
  // solid.json forbids innerHTML even with a static HTML string, so the
  // test expects both innerHTML uses in Broken.tsx to be reported.
  assert.equal(run.stdout.match(/solid\(no-innerhtml\)/g)?.length, 2, run.stdout);
  // These reports hold the eslint-plugin-solid peer floor at 0.20: 0.19 passes createDeferred at module scope and a
  // value a declared handler captures.
  assert.match(
    run.stdout,
    /Broken\.tsx:\d+:\d+: createDeferred at module scope .* \[Error\/solid\(no-module-scope-reactive-primitive\)\]/,
    run.stdout,
  );
  assert.match(
    run.stdout,
    /Broken\.tsx:\d+:\d+: 'current' captures .* \[Error\/solid\(reactivity\)\]/,
    run.stdout,
  );
  // typescript.json lets only infra call the console, so a Logger.ts elsewhere is reported.
  assert.doesNotMatch(run.stdout, /infra\/logger\.ts/, run.stdout);
  // A feature's infra/ is infra, and a test is not the program, so neither is reported for the console.
  assert.doesNotMatch(run.stdout, /features\/a\/infra\/sink\.ts:.*no-console/, run.stdout);
  assert.doesNotMatch(run.stdout, /TestFile\.test\.ts:.*no-console/, run.stdout);
  // A test may set innerHTML, but a native dialog is banned there too.
  assert.doesNotMatch(run.stdout, /TestFile\.test\.ts:.*'innerHTML'/, run.stdout);
  assert.match(run.stdout, /TestFile\.test\.ts:\d+:\d+: 'self\.confirm' is restricted/, run.stdout);
  // no-alert reads window and globalThis, and no-restricted-properties catches the dialogs on self.
  assert.match(run.stdout, /Broken\.tsx:\d+:\d+: 'self\.prompt' is restricted/, run.stdout);
  assert.match(
    run.stdout,
    /utils\/Logger\.ts:\d+:\d+: .* \[Error\/eslint\(no-console\)\]/,
    run.stdout,
  );
});

// test/platforms-plugin.ts builds the platform rules over the preset's platforms and one more, electron, which ships
// in no preset. Its fixture holds a bad-* file for each check, bad-env-* for the environment rule's: the platform's SDK
// and globals outside its adapter, its adapter outside the entrypoints, and an entrypoint that mixes it with chrome.
// The plugin imports dist/, which `mise run test` builds first.
await test("a platform added as one entry of the table gets every platform check", () => {
  const run = spawnSync("npx", ["oxlint", "--format", "unix"], {
    cwd: new URL("platforms", import.meta.url),
    encoding: "utf8",
  });
  assert.deepEqual(
    reports(run.stdout),
    brokenReports("platforms", "kk-forge-platforms"),
    run.stdout + run.stderr,
  );
});

function brokenReports(fixture: string, plugin: string): string[] {
  return readdirSync(new URL(fixture, import.meta.url), { recursive: true, encoding: "utf8" })
    .filter((file) => /^bad-.*\.tsx?$/.test(basename(file)))
    .map(
      (file) =>
        `${file} ${plugin}(${basename(file).startsWith("bad-env-") ? "environment" : "layers"})`,
    )
    .toSorted((left, right) => left.localeCompare(right));
}

/**
 * Returns each `<path> <rule>` an oxlint run reports, sorted. It first checks that the run's problem total counts only
 * those, so a problem with no rule, such as a fixture that fails to parse, fails the test.
 */
function reports(stdout: string): string[] {
  const tagged = [...stdout.matchAll(/^(\S+?):\d+:\d+: .* \[\w+\/(\S+)\]$/gm)].map(
    (match) => `${match[1]} ${match[2]}`,
  );
  assert.equal(Number(/^(\d+) problems?$/m.exec(stdout)?.[1] ?? 0), tagged.length, stdout);
  return tagged.toSorted((left, right) => left.localeCompare(right));
}

type Restrictions = [string, ...{ object?: string; property: string }[]];
type Preset = {
  rules: Record<string, Restrictions>;
  overrides: { files: string[]; rules: Record<string, Restrictions> }[];
};

/** Tells whether a parsed preset has the rules and overrides the test reads, the shape oxlint's config schema gives. */
function isPreset(value: unknown): value is Preset {
  return (
    typeof value === "object" &&
    value !== null &&
    "rules" in value &&
    typeof value.rules === "object" &&
    "overrides" in value &&
    Array.isArray(value.overrides)
  );
}

// oxlint replaces a rule's base options with an override's, so the test-file list of no-restricted-properties is a
// copy. This test fails when a restriction added to the base list is missing from the copy, which would leave tests
// free of it. typescript.json keeps its comments on lines of their own, so dropping those lines leaves plain JSON.
await test("the test-file override keeps every restriction of the base list but the HTML ones", () => {
  const preset: unknown = JSON.parse(
    readFileSync(new URL("../typescript.json", import.meta.url), "utf8").replace(
      /^\s*\/\/.*$/gm,
      "",
    ),
  );
  assert.ok(isPreset(preset), "typescript.json holds rules and overrides");
  const rule = "eslint/no-restricted-properties";
  const testFiles = preset.overrides.find((override) => override.files.includes("**/*.test.*"));
  const htmlProperties = new Set(["innerHTML", "outerHTML", "insertAdjacentHTML"]);
  const [level, ...restrictions] = preset.rules[rule] ?? [];

  assert.deepEqual(testFiles?.rules[rule], [
    level,
    ...restrictions.filter((restriction) => !htmlProperties.has(restriction.property)),
  ]);
});

await test("a port follows a changed package import without a source edit", (context) => {
  const root = mkdtempSync(join(tmpdir(), "port-"));
  context.after(() => rmSync(root, { recursive: true }));
  const feature = join(root, "src/features/a");
  mkdirSync(feature, { recursive: true });
  const manifest = join(root, "package.json");
  writeFileSync(manifest, "{}");
  writeFileSync(
    join(feature, "port.ts"),
    'export const load = () => import("#src/entities/$\\u0069tem/exports");',
  );
  let now = 0;
  context.mock.method(performance, "now", () => now);
  assert.deepEqual(portEntities(feature), []);
  writeFileSync(manifest, JSON.stringify({ imports: { "#src/*": "./src/*" } }));
  now = 1001;
  assert.deepEqual(portEntities(feature), [join(root, "src/entities/$item")]);
});

// The tests pack the package as npm publishes it, so they lint through the
// built plugin a consumer installs.
await test("the packed package", async (packedPackage) => {
  const packed = mkdtempSync(join(tmpdir(), "oxlint-config-"));
  packedPackage.after(() => rmSync(packed, { recursive: true, force: true }));
  // The test skips prepack's build, which `mise run test` has run already, so it rewrites no dist/ file that a parallel
  // `mise run lint` is loading.
  const pack = spawnSync(
    "npm",
    ["pack", "--silent", "--ignore-scripts", "--pack-destination", packed],
    {
      cwd: new URL("..", import.meta.url),
      encoding: "utf8",
    },
  );
  assert.equal(pack.status, 0, pack.stderr);
  const tarball = join(packed, pack.stdout.trim().split("\n").at(-1) ?? "");

  // The test installs the tarball outside the repo, so the plugin resolves only the dependencies
  // the package declares. --legacy-peer-deps skips the peers, so the plugin uses the repo's own.
  const installed = join(packed, "layers");
  mkdirSync(installed);
  writeFileSync(join(installed, "package.json"), JSON.stringify({ private: true }));
  const install = spawnSync(
    "npm",
    [
      "install",
      "--prefer-offline",
      "--ignore-scripts",
      "--legacy-peer-deps",
      "--no-audit",
      "--no-fund",
      tarball,
    ],
    { cwd: installed, encoding: "utf8" },
  );
  assert.equal(install.status, 0, install.stdout + install.stderr);
  writeFileSync(
    join(installed, "consumer.json"),
    JSON.stringify({ extends: ["./node_modules/@kk-forge/oxlint-config/layers.json"] }),
  );
  // The config for test/app-pairs lets apps/desktop import apps/web and apps/tool by name, as a consumer's config would.
  writeFileSync(
    join(installed, "app-pairs.json"),
    JSON.stringify({
      extends: ["./node_modules/@kk-forge/oxlint-config/layers.json"],
      rules: {
        "kk-forge/layers": ["error", { apps: { "apps/desktop": ["apps/web", "apps/tool"] } }],
      },
    }),
  );
  const stdouts = new Map<string, string>();
  // A fixture's bad-* files each break one rule, bad-env-* the environment one. test/standalone lays out apps/ and
  // packages/ under a root that declares no workspaces, so it holds no bad-* file and gets no report.
  for (const fixture of ["layers", "monorepo", "standalone", "app-pairs"]) {
    const config = fixture === "app-pairs" ? "app-pairs.json" : "consumer.json";
    await packedPackage.test(
      `layers.json reports each problem of the ${fixture} fixture and nothing else`,
      () => {
        const run = spawnSync(
          "npx",
          ["oxlint", "-c", join(installed, config), "--format", "unix"],
          { cwd: new URL(fixture, import.meta.url), encoding: "utf8" },
        );
        stdouts.set(fixture, run.stdout);
        assert.deepEqual(
          reports(run.stdout),
          brokenReports(fixture, "kk-forge"),
          run.stdout + run.stderr,
        );
      },
    );
  }

  await packedPackage.test(
    "layers.json names the problem of each subpath, alias, package count and app pair",
    () => {
      for (const [fixture, file, message] of layerMessages) {
        const stdout = stdouts.get(fixture) ?? "";
        const reported = new RegExp(
          `^${file}:\\d+:\\d+: (.*) \\[Error/kk-forge\\(layers\\)\\]$`,
          "m",
        ).exec(stdout)?.[1];
        assert.equal(reported, message, `${fixture}/${file}\n${stdout}`);
      }
    },
  );

  const modules = join(installed, "node_modules");
  symlinkSync(
    fileURLToPath(new URL("../node_modules/eslint-plugin-solid", import.meta.url)),
    join(modules, "eslint-plugin-solid"),
    "junction",
  );

  function lintConsumer(fixture: string) {
    const cwd = join(packed, fixture);
    cpSync(new URL(fixture, import.meta.url), cwd, {
      recursive: true,
      filter: (path) => basename(path) !== "node_modules",
    });
    symlinkSync(modules, join(cwd, "node_modules"), "junction");
    return spawnSync("oxlint", ["--format", "unix", "--ignore-pattern", "node_modules"], {
      cwd,
      encoding: "utf8",
    });
  }

  const uiReports = [
    "src/features/controls/bad-alias.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-barrel.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-dynamic.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-empty.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-equals.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-hash.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-path.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-require.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-star.ts kk-forge(ui-primitives)",
    "src/features/controls/bad-tabs.tsx kk-forge(shared-tabs)",
    "src/features/controls/bad-template.tsx kk-forge(shared-tabs)",
  ];
  await packedPackage.test("ui.json works on its own", () => {
    const config = join(modules, "@kk-forge/oxlint-config/ui.json");
    const run = spawnSync(
      "oxlint",
      ["-c", config, "--format", "unix", "src/features/controls", "src/shared/ui"],
      { cwd: new URL("consumer", import.meta.url), encoding: "utf8" },
    );
    assert.deepEqual(reports(run.stdout), uiReports, run.stdout + run.stderr);
  });

  // Each file named bad-* or in a bad-* folder breaks a rule, as
  // does each index.ts outside an entrypoint. The features badSurface,
  // badEmpty, badIdentifier and badTsx report in exports.ts and the use cases file.
  await packedPackage.test(
    "a WXT app with Solid gets a report for each broken rule and nothing else",
    () => {
      const run = lintConsumer("consumer");
      assert.deepEqual(
        reports(run.stdout),
        [
          "src/entrypoints/bad-call-option/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-default-call/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-default-parameter/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-flat.ts kk-forge(wxt-entrypoint-folder)",
          "src/entrypoints/bad-generator/index.ts eslint(require-yield)",
          "src/entrypoints/bad-generator/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-identifier-option/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-iife/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-logic/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-main-argument/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-nested-arrow/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-nested-call/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-render/index.tsx kk-forge(launcher)",
          "src/entrypoints/bad-then/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-two-calls/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-two-functions/index.ts kk-forge(launcher)",
          "src/entrypoints/bad-two/index.ts kk-forge(launcher)",
          "src/features/a/bad-feature.ts kk-forge(layers)",
          "src/features/a/bad-side-effect.ts import(no-unassigned-import)",
          "src/features/a/index.ts kk-forge(no-index-files)",
          "src/features/badEmpty/badEmptyUseCases.ts kk-forge(layers)",
          "src/features/badIdentifier/badIdentifierUseCases.ts kk-forge(layers)",
          "src/features/badSurface/badSurfaceUseCases.background.ts kk-forge(layers)",
          "src/features/badSurface/badSurfaceUseCases.ts kk-forge(layers)",
          "src/features/badSurface/badSurfaceUseCases.ts kk-forge(layers)",
          "src/features/badSurface/badSurfaceUseCases.ts kk-forge(layers)",
          "src/features/badSurface/badSurfaceUseCases.ts kk-forge(layers)",
          "src/features/badSurface/exports.background.ts kk-forge(layers)",
          "src/features/badSurface/exports.ts kk-forge(layers)",
          "src/features/badSurface/exports.ts kk-forge(layers)",
          "src/features/badSurface/exports.ts kk-forge(layers)",
          "src/features/badSurface/exports.ts kk-forge(layers)",
          "src/features/badSurface/exports.ts kk-forge(layers)",
          "src/features/badSurface/exports.ts kk-forge(layers)",
          "src/features/badSurface/exports.ts kk-forge(layers)",
          "src/features/badTsx/badTsxUseCases.tsx kk-forge(layers)",
          ...[...uiReports, "src/features/controls/bad-hash.ts kk-forge(layers)"].toSorted(
            (left, right) => left.localeCompare(right),
          ),
          "src/features/html/bad-assign.ts kk-forge(no-html-key)",
          "src/features/html/bad-computed.ts kk-forge(no-html-key)",
          "src/features/html/bad-prop.tsx kk-forge(no-html-key)",
          "src/features/html/bad-reflect.ts kk-forge(no-html-key)",
          "src/features/html/bad-spread.tsx kk-forge(no-html-key)",
          "src/features/html/bad-string.ts kk-forge(no-html-key)",
          "src/features/html/bad-template.ts kk-forge(no-html-key)",
          "src/features/list/bad-and.tsx kk-forge(no-conditional-map)",
          "src/features/list/bad-nullish.tsx kk-forge(no-conditional-map)",
          "src/features/list/bad-or.tsx kk-forge(no-conditional-map)",
          "src/features/list/bad-plain.tsx solid(prefer-for)",
          "src/features/list/bad-ternary.tsx kk-forge(no-conditional-map)",
          "src/features/svg/bad-nested.tsx kk-forge(no-inline-svg)",
          "src/features/svg/bad-nested.tsx kk-forge(no-inline-svg)",
          "src/features/svg/bad-path.tsx kk-forge(no-inline-svg)",
          "src/features/svg/bad-svg-path.tsx kk-forge(no-inline-svg)",
          "src/features/svg/bad-svg-svg.tsx kk-forge(no-inline-svg)",
          "src/features/svg/bad-svg.tsx kk-forge(no-inline-svg)",
          "src/index.ts kk-forge(no-index-files)",
          "tests/bad-deep.ts kk-forge(layers)",
        ],
        run.stdout + run.stderr,
      );
    },
  );

  // test/solid-start is a SolidStart app that extends typescript.json, solid.json and solid-start.json. Each file
  // named bad-* or in a bad-* folder breaks kk-forge/launcher. The test beside a route holds logic and gets no report.
  await packedPackage.test(
    "a SolidStart app gets a report for each launcher that holds more than one line",
    () => {
      const run = lintConsumer("solid-start");
      assert.deepEqual(
        reports(run.stdout),
        [
          "bad-app/src/app.tsx kk-forge(launcher)",
          "bad-entry/src/entry-client.tsx kk-forge(launcher)",
          "src/entrypoints/site/routes/bad-api.ts kk-forge(launcher)",
          "src/entrypoints/site/routes/bad-call-object.tsx kk-forge(launcher)",
          "src/entrypoints/site/routes/bad-global.tsx kk-forge(launcher)",
          "src/entrypoints/site/routes/bad-page.tsx kk-forge(launcher)",
          "src/entrypoints/site/routes/bad-reexport.tsx kk-forge(launcher)",
          "src/entrypoints/site/routes/bad-type-import.tsx kk-forge(launcher)",
        ],
        run.stdout + run.stderr,
      );
    },
  );
});

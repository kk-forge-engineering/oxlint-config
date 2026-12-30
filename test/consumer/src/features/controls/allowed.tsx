import type { ButtonProps } from "@ui-sdk/solid/button";
import { type TooltipProps } from "@corvu/tooltip";
import "@ui-sdk/solid/theme.css";

export type { ButtonProps, TooltipProps };
export { type TabProps } from "@ui-sdk/solid/tabs";
export type { InputProps } from "@ui-sdk/solid/input";
export * from "@ui-sdk/solid-extra";
export * from "@corvu-tools/tabs";
export const load = (require: (id: string) => unknown) => require("@corvu/disclosure");
export const resolve = (id: string) => import(id);

declare const Panel: (props: { role: string }) => unknown;
export const Form = (props: { role: string }) => (
  <>
    <button type="button">Save</button>
    <input type="checkbox" role="switch" aria-checked="true" aria-label="Active" />
    <select aria-label="Theme" />
    <Panel role="tablist" />
    <div role={props.role} />
    <div role="tablist" {...props} />
  </>
);

export * from "@corvu/utils";
export * from "@ui-sdk/solid/text-match";
export * from "@ui-sdk/solid/package.json";
export * from "local";

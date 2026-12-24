import appBn from "./app.bn.json";
import appEn from "./app.en.json";
import { web } from "./web";

export type Lang = "bn" | "en";
export type Key = keyof typeof appEn | keyof typeof web;
export type Vars = Record<string, string | number>;
export type T = (key: Key, vars?: Vars) => string;

export function translate(lang: Lang, key: Key, vars: Vars = {}): string {
  let text: string =
    key in web
      ? web[key as keyof typeof web][lang === "en" ? 0 : 1]
      : (lang === "en" ? appEn : appBn)[key as keyof typeof appEn];
  if (!text) return key;
  // The app's plural form: {count, plural, =0{..} =1{..} other{..}}
  text = text.replace(/\{(\w+), plural, ((?:(?:=\d+|other)\{(?:[^{}]|\{\w+\})*\}\s*)+)\}/g, (_, name: string, body: string) => {
    const forms = Object.fromEntries([...body.matchAll(/(=\d+|other)\{((?:[^{}]|\{\w+\})*)\}/g)].map((m) => [m[1], m[2]]));
    return forms[`=${vars[name]}`] ?? forms.other ?? "";
  });
  return text.replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all));
}

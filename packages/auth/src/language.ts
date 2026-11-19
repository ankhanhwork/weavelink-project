export type Lang = "en" | "vi";
export const LANG_COOKIE = "weavelink_lang";
export const toLang = (value: string | undefined): Lang => (value === "vi" ? "vi" : "en");

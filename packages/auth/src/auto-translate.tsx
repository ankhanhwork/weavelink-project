"use client";

import { useEffect } from "react";

import type { Lang } from "./language";
import { translate } from "./vi-translate";

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);
type Translator = (raw: string) => string;
const ATTRS = ["placeholder", "aria-label", "title", "alt"];

// shortcut: translates rendered text after hydration (a brief English flash is possible) and only exact dictionary
// matches; move strings into per-component messages if the UI grows or the flash becomes a problem.
function walk(root: Node, text: Translator) {
  if (root.nodeType === Node.TEXT_NODE) return fixText(root as Text, text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (el.closest("[data-no-translate]")) return;
  // A textarea keeps what the user typed; its placeholder and label are interface wording.
  if (!SKIP.has(el.tagName) || el.tagName === "TEXTAREA") fixAttrs(el, text);
  if (SKIP.has(el.tagName)) return;
  el.childNodes.forEach(node => walk(node, text));
}
function fixText(node: Text, text: Translator) {
  const parent = node.parentElement;
  if (!parent || SKIP.has(parent.tagName) || parent.closest("[data-no-translate]")) return;
  const raw = node.nodeValue ?? "";
  const out = text(raw);
  if (out !== raw) node.nodeValue = out;
}
function fixAttrs(el: Element, text: Translator) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v) { const out = text(v); if (out !== v) el.setAttribute(a, out); }
  }
}

// Interface wording only: data from the database (names, addresses, notes) is never touched.
export function AutoTranslate({ lang, messages }: { lang: Lang; messages?: Readonly<Record<string, string>> }) {
  useEffect(() => {
    const text = (raw: string) => translate(raw, lang, messages);
    const update = (node: Node) => walk(node, text);
    update(document.body);
    document.title = text(document.title);
    let queued = false;
    const pending = new Set<Node>();
    const flush = () => { queued = false; pending.forEach(update); pending.clear(); };
    const observer = new MutationObserver(records => {
      for (const r of records) {
        if (r.type === "attributes") pending.add(r.target);
        else if (r.type === "characterData") pending.add(r.target);
        else r.addedNodes.forEach(n => pending.add(n));
      }
      if (!queued) { queued = true; setTimeout(flush, 30); }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => observer.disconnect();
  }, [lang, messages]);
  return null;
}

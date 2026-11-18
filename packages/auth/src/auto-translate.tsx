"use client";

import { useEffect } from "react";

import type { Lang } from "./language";
import { translate } from "./vi-translate";

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);
let LANG: Lang = "vi";
const ATTRS = ["placeholder", "aria-label", "title", "alt"];

// shortcut: translates rendered text after hydration (a brief English flash is possible) and only exact dictionary
// matches; move strings into per-component messages if the UI grows or the flash becomes a problem.
function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return fixText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (SKIP.has(el.tagName) || el.closest("[data-no-translate]")) return;
  fixAttrs(el);
  el.childNodes.forEach(walk);
}
function fixText(node: Text) {
  const parent = node.parentElement;
  if (!parent || SKIP.has(parent.tagName) || parent.closest("[data-no-translate]")) return;
  const raw = node.nodeValue ?? "";
  const out = translate(raw, LANG);
  if (out !== raw) node.nodeValue = out;
}
function fixAttrs(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v) { const out = translate(v, LANG); if (out !== v) el.setAttribute(a, out); }
  }
}

// Interface wording only: data from the database (names, addresses, notes) is never touched.
export function AutoTranslate({ lang }: { lang: Lang }) {
  useEffect(() => {
    LANG = lang;
    walk(document.body);
    document.title = translate(document.title, LANG);
    let queued = false;
    const pending = new Set<Node>();
    const flush = () => { queued = false; pending.forEach(walk); pending.clear(); };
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
  }, [lang]);
  return null;
}

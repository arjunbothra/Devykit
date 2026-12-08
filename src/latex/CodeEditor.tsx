"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorState, Compartment } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, highlightSpecialChars } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { StreamLanguage, HighlightStyle, syntaxHighlighting, bracketMatching, foldGutter, indentOnInput } from "@codemirror/language";
import { stex } from "@codemirror/legacy-modes/mode/stex";
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, type CompletionContext } from "@codemirror/autocomplete";
import { searchKeymap, highlightSelectionMatches } from "@codemirror/search";
import { tags as t } from "@lezer/highlight";

export type EditorHandle = {
  /** Wrap the selection (or insert at the cursor) with before/after. */
  wrap: (before: string, after?: string, placeholder?: string) => void;
  goto: (line: number) => void;
  focus: () => void;
};

const theme = EditorView.theme(
  {
    "&": { height: "100%", fontSize: "13px", backgroundColor: "transparent", color: "var(--fg)" },
    ".cm-scroller": { fontFamily: "var(--font-mono), ui-monospace, SFMono-Regular, Menlo, monospace", lineHeight: "1.6" },
    ".cm-content": { caretColor: "var(--accent)", padding: "10px 0" },
    ".cm-cursor": { borderLeftColor: "var(--accent)", borderLeftWidth: "2px" },
    ".cm-gutters": { backgroundColor: "transparent", color: "var(--muted)", border: "none" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--fg)" },
    ".cm-activeLine": { backgroundColor: "rgba(255,255,255,0.035)" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "rgba(169,155,255,0.28) !important" },
    ".cm-selectionMatch": { backgroundColor: "rgba(169,155,255,0.14)" },
    "&.cm-focused .cm-matchingBracket": { backgroundColor: "rgba(169,155,255,0.25)", outline: "none" },
    ".cm-foldGutter span": { color: "var(--muted)" },
    ".cm-tooltip": { backgroundColor: "#1d1d24", border: "1px solid var(--border)", borderRadius: "10px", overflow: "hidden" },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--accent-soft)", color: "var(--fg)" },
    ".cm-panels": { backgroundColor: "#1d1d24", color: "var(--fg)", borderColor: "var(--border)" },
    ".cm-panels input, .cm-panels button": { color: "var(--fg)" },
    ".cm-searchMatch": { backgroundColor: "rgba(255,200,80,0.25)" },
    ".cm-errorLine": { backgroundColor: "rgba(255,90,90,0.12)" },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: t.tagName, color: "#b5a8ff" }, // \commands
  { tag: [t.keyword, t.atom], color: "#7dd3fc" },
  { tag: t.comment, color: "#7a7a88", fontStyle: "italic" },
  { tag: [t.bracket, t.paren, t.squareBracket], color: "#c9c9d6" },
  { tag: t.string, color: "#86efac" },
  { tag: t.number, color: "#fbbf24" },
  { tag: [t.variableName, t.special(t.variableName)], color: "#f9a8d4" },
  { tag: t.keyword, color: "#7dd3fc" },
  { tag: t.invalid, color: "#f87171" },
]);

const COMMANDS = [
  "section{}", "subsection{}", "subsubsection{}", "paragraph{}", "textbf{}", "textit{}", "emph{}", "underline{}", "texttt{}",
  "begin{itemize}", "begin{enumerate}", "begin{equation}", "begin{align}", "begin{figure}", "begin{table}", "begin{tabular}{}", "begin{center}",
  "end{}", "item ", "label{}", "ref{}", "eqref{}", "cite{}", "footnote{}", "href{}{}", "url{}", "includegraphics[width=\\linewidth]{}",
  "caption{}", "centering", "frac{}{}", "sqrt{}", "sum_{}^{}", "int_{}^{}", "alpha", "beta", "gamma", "delta", "epsilon", "theta", "lambda", "mu", "pi", "sigma", "omega",
  "usepackage{}", "documentclass{}", "maketitle", "tableofcontents", "newpage", "vspace{}", "hspace{}", "noindent", "textwidth", "linewidth",
  "small", "large", "Large", "footnotesize", "hline", "today", "title{}", "author{}", "date{}",
];
function latexCompletions(ctx: CompletionContext) {
  const word = ctx.matchBefore(/\\[a-zA-Z]*/);
  if (!word || (word.from === word.to && !ctx.explicit)) return null;
  return { from: word.from + 1, options: COMMANDS.map((c) => ({ label: c.replace(/[{[].*$/, ""), apply: c, detail: c.includes("{") ? c.slice(c.search(/[{[]/)) : undefined, type: "keyword" })), validFor: /^[a-zA-Z]*$/ };
}

type Props = { value: string; docKey: string; onChange: (v: string) => void; onSave?: () => void; readOnly?: boolean };

export const CodeEditor = forwardRef<EditorHandle, Props>(function CodeEditor({ value, docKey, onChange, onSave, readOnly }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const cbs = useRef({ onChange, onSave });
  const ro = useRef(new Compartment());
  useEffect(() => { cbs.current = { onChange, onSave }; });

  // One view; swapping files replaces its state (own undo history per open).
  useEffect(() => {
    const v = new EditorView({ parent: host.current! });
    view.current = v;
    return () => { v.destroy(); view.current = null; };
  }, []);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.setState(
      EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(), highlightActiveLineGutter(), highlightSpecialChars(), history(), foldGutter(), drawSelection(),
          indentOnInput(), bracketMatching(), closeBrackets(), autocompletion({ override: [latexCompletions] }), highlightActiveLine(), highlightSelectionMatches(),
          EditorView.lineWrapping, StreamLanguage.define(stex), syntaxHighlighting(highlight), theme,
          ro.current.of(EditorState.readOnly.of(!!readOnly)),
          keymap.of([
            { key: "Mod-s", preventDefault: true, run: () => { cbs.current.onSave?.(); return true; } },
            { key: "Mod-Enter", preventDefault: true, run: () => { cbs.current.onSave?.(); return true; } },
            { key: "Mod-b", run: (ed) => { wrapIn(ed, "\\textbf{", "}"); return true; } },
            { key: "Mod-i", run: (ed) => { wrapIn(ed, "\\textit{", "}"); return true; } },
            ...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...completionKeymap, indentWithTab,
          ]),
          EditorView.updateListener.of((u) => { if (u.docChanged) cbs.current.onChange(u.state.doc.toString()); }),
        ],
      }),
    );
    // Only when switching files: typing keeps the same state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey]);

  useEffect(() => {
    view.current?.dispatch({ effects: ro.current.reconfigure(EditorState.readOnly.of(!!readOnly)) });
  }, [readOnly]);

  useImperativeHandle(ref, () => ({
    wrap: (before, after = "", placeholder = "") => { if (view.current) wrapIn(view.current, before, after, placeholder); },
    goto: (line) => {
      const v = view.current;
      if (!v) return;
      const l = v.state.doc.line(Math.min(Math.max(1, line), v.state.doc.lines));
      v.dispatch({ selection: { anchor: l.from, head: l.to }, effects: EditorView.scrollIntoView(l.from, { y: "center" }) });
      v.focus();
    },
    focus: () => view.current?.focus(),
  }));

  return <div ref={host} className="h-full min-h-0 overflow-hidden" />;
});

function wrapIn(v: EditorView, before: string, after: string, placeholder = "") {
  const { from, to } = v.state.selection.main;
  const sel = v.state.sliceDoc(from, to) || placeholder;
  v.dispatch({
    changes: { from, to, insert: before + sel + after },
    selection: { anchor: from + before.length, head: from + before.length + sel.length },
    scrollIntoView: true,
  });
  v.focus();
}

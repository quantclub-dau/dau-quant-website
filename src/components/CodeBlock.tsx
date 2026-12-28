import { isValidElement, type ReactNode } from "react";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

const languages = {
  python: () => import("shiki/langs/python.mjs"),
  cpp: () => import("shiki/langs/cpp.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
};
const init = () =>
  createHighlighterCore({
    themes: [
      import("shiki/themes/github-dark.mjs"),
      import("shiki/themes/github-light.mjs"),
    ],
    langs: Object.values(languages).map((load) => load()),
    engine: createJavaScriptRegexEngine(),
  });
let engine: ReturnType<typeof init> | undefined;
export default async function CodeBlock({
  children,
}: {
  children?: ReactNode;
}) {
  if (!isValidElement<{ className?: string; children?: ReactNode }>(children))
    return <pre>{children}</pre>;
  const { className, children: body } = children.props;
  const lang = className?.replace(/^language-/, "");
  if (
    !lang ||
    !Object.hasOwn(languages, lang) ||
    typeof body !== "string" ||
    body.length > 30000
  )
    return <pre>{children}</pre>;
  try {
    const shiki = await (engine ??= init());
    const html = shiki.codeToHtml(body.trimEnd(), {
      lang,
      themes: { dark: "github-dark", light: "github-light" },
      defaultColor: "dark",
    });
    return (
      <div className="code-sample" dangerouslySetInnerHTML={{ __html: html }} />
    );
  } catch {
    return <pre>{children}</pre>;
  }
}

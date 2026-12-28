import Markdown from "react-markdown";
import CodeBlock from "./CodeBlock";
import math from "remark-math";
import katex from "rehype-katex";
import gfm from "remark-gfm";
import "katex/dist/katex.min.css";
export function MathText({ children }: { children: string }) {
  return (
    <div className="prose">
      <Markdown
        skipHtml
        components={{ pre: CodeBlock }}
        remarkPlugins={[gfm, math]}
        rehypePlugins={[katex]}
        disallowedElements={["img"]}
      >
        {children}
      </Markdown>
    </div>
  );
}

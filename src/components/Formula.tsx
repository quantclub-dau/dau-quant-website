import katex from "katex";
import "katex/dist/katex.min.css";
// Only for fixed expressions in the source. Club content goes through MathText.
export function Formula({ tex }: { tex: string }) {
  return (
    <span
      className="formula"
      dangerouslySetInnerHTML={{ __html: katex.renderToString(tex) }}
    />
  );
}

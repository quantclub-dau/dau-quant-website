import { useEffect } from "react";
// Not in TypeScript’s browser types yet. Browsers without it skip only the Back question.
type Traversal = Event & { navigationType: string };
const ask = () => confirm("Discard your unsaved changes?");
// Asks before a link, the Back button, a reload or a closed tab throws work away.
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    const leave = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (
        link &&
        link.getAttribute("target") !== "_blank" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !ask()
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    // The router answers popstate before this hook could, so stop Back earlier than that.
    const history = (window as { navigation?: EventTarget }).navigation;
    const back = (e: Event) => {
      if (
        (e as Traversal).navigationType === "traverse" &&
        e.cancelable &&
        !ask()
      )
        e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    history?.addEventListener("navigate", back);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      history?.removeEventListener("navigate", back);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty]);
}

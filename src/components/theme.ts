export function flipTheme() {
  const root = document.documentElement,
    next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try {
    localStorage.setItem("dau-theme", next);
  } catch {}
}

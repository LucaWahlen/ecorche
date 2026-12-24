export function initThemeToggle() {
  const root = document.documentElement;
  const button = document.querySelector("#theme-toggle")!;
  const getNext = () => (root.dataset.theme === "dark" ? "light" : "dark");
  const updateLabel = () => button.setAttribute("aria-label", `Switch to ${getNext()} mode`);

  button.addEventListener("click", () => {
    const next = getNext();

    // Without this, every colour transition on the page would run at its own speed.
    root.classList.add("is-theme-switching");
    root.dataset.theme = next;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => root.classList.remove("is-theme-switching")),
    );

    try {
      localStorage.setItem("theme-preference", next);
    } catch {
      // Storage can be blocked. The choice then lasts until the page is closed.
    }

    updateLabel();
  });

  updateLabel();
}

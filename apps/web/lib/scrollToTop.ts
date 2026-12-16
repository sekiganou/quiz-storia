/** Scrolls to the top after the next render. */
export const scrollToTop = () =>
  requestAnimationFrame(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

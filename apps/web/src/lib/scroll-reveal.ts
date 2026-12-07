/** Prepare only offscreen blocks; server-rendered and already-visible content never flashes. */
export function observeScrollReveal(elements: Element[]): () => void {
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return () => {};
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (preference.matches || document.hidden) return () => {};

  const animations = new Map<Element, Animation>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const animation = animations.get(entry.target);
      if (!animation || animation.playState !== "paused") continue;
      observer.unobserve(entry.target);
      animation.play();
      void animation.finished.catch(() => {}).then(() => {
        animation.cancel();
        animations.delete(entry.target);
      });
    }
  }, { threshold: 0, rootMargin: "0px 0px -32px 0px" });

  for (const element of elements) {
    if (element.getBoundingClientRect().top < window.innerHeight) continue;
    const animation = element.animate([
      { opacity: 0, transform: "translate3d(0, 16px, 0)" },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ], { duration: 480, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" });
    animation.pause();
    animation.currentTime = 0;
    animations.set(element, animation);
    observer.observe(element);
  }

  const revealAll = () => {
    observer.disconnect();
    for (const animation of animations.values()) animation.cancel();
    animations.clear();
  };
  const onPreference = () => { if (preference.matches) revealAll(); };
  const onVisibility = () => { if (document.hidden) revealAll(); };
  preference.addEventListener("change", onPreference);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    revealAll();
    preference.removeEventListener("change", onPreference);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

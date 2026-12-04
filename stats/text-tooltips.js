(() => {
  const selector = "[data-text-tooltip]";
  const tooltip = document.createElement("div");
  tooltip.id = "statsTextTooltip";
  tooltip.className = "stats-player-stat-tooltip stats-text-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.hidden = true;
  document.body.append(tooltip);

  let active;
  let owner;
  let previousDescription;
  const observer = new MutationObserver(() => {
    if (active && !active.isConnected) hide();
  });

  function hide() {
    if (owner && previousDescription !== null) owner.setAttribute("aria-describedby", previousDescription);
    else owner?.removeAttribute("aria-describedby");
    tooltip.hidden = true;
    observer.disconnect();
    active = owner = null;
  }

  function show(anchor) {
    const text = anchor.dataset.textTooltip;
    if (!text || anchor === active) return;
    hide();
    active = anchor;
    owner = anchor.closest("a, button") || anchor;
    previousDescription = owner.getAttribute("aria-describedby");
    owner.setAttribute("aria-describedby", [previousDescription, tooltip.id].filter(Boolean).join(" "));
    tooltip.textContent = text;
    tooltip.hidden = false;

    const bounds = anchor.getBoundingClientRect();
    const { width, height } = tooltip.getBoundingClientRect();
    const padding = 8;
    const frame = window.frameElement?.getBoundingClientRect();
    const topEdge = frame ? Math.max(padding, padding - frame.top) : padding;
    const bottomEdge = frame ? Math.min(window.innerHeight, window.parent.innerHeight - frame.top) : window.innerHeight;
    const below = bounds.bottom + padding;
    const above = bounds.top - height - padding;
    const left = Math.max(padding, Math.min(bounds.left, document.documentElement.clientWidth - width - padding));
    const top = below + height + padding <= bottomEdge ? below : Math.max(topEdge, above);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    observer.observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener("pointerover", event => {
    const anchor = event.target.closest?.(selector);
    if (anchor && event.pointerType !== "touch") show(anchor);
  });
  document.addEventListener("pointerout", event => {
    if (active && !active.contains(event.relatedTarget) && document.activeElement !== owner) hide();
  });
  document.addEventListener("focusin", event => {
    const anchor = event.target.closest(selector) || event.target.querySelector(selector);
    if (anchor) show(anchor);
  });
  document.addEventListener("focusout", event => {
    if (owner && !owner.contains(event.relatedTarget)) hide();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") hide();
  });
  window.addEventListener("scroll", hide, { capture: true, passive: true });
  window.addEventListener("resize", hide);
})();

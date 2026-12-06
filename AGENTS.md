# Interface layering

When changing popups, overlays, or embedded players, check their parent stacking contexts and overflow, not just the popup's own z-index. Verify in the real site shell that the overlay and backdrop appear above the embedded page, controls remain clickable, and closing restores normal interaction. Check desktop and a narrow viewport when the layout is responsive.

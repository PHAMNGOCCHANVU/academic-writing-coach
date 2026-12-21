/**
 * Creates a lightweight transparent spacer widget (Decoration.widget) used in Layer 2
 * to push overflowing content across the fixed physical Footer + Gap + Header zone of Layer 1.
 *
 * Because Header/Footer/Gap now live on the fixed physical backdrop layer (position: absolute),
 * this widget never repaints or flickers the footer/header when the user types.
 */

export interface PageBreakWidgetOptions {
  pageNumber: number; // Previous page number (1-indexed)
  spacerHeight: number; // Remaining height on previous page + cross-page jump height
}

export function createPageBreakWidget(options: PageBreakWidgetOptions): HTMLElement {
  const { pageNumber, spacerHeight } = options;

  const spacer = document.createElement("div");
  spacer.className = "page-break-widget page-break-spacer-only";
  spacer.setAttribute("contenteditable", "false");
  spacer.setAttribute("data-page-break", "true");
  spacer.setAttribute("data-page-number", String(pageNumber));
  spacer.style.height = `${Math.max(0, Math.round(spacerHeight))}px`;

  return spacer;
}

/**
 * Utilities for calculating page dimensions and layout measurements
 * conforming to A4 specifications and Decree 30/2020/NĐ-CP.
 */

export interface PageSetupConfig {
  size?: string;
  marginTop?: number; // mm
  marginBottom?: number; // mm
  marginLeft?: number; // mm
  marginRight?: number; // mm
}

export const DEFAULT_PAGE_SETUP: Required<PageSetupConfig> = {
  size: "A4",
  marginTop: 20,
  marginBottom: 20,
  marginLeft: 30,
  marginRight: 20,
};

export const MM_TO_PX_RATIO = 96 / 25.4; // ~3.7795 px per mm at 96 DPI

export function mmToPx(mm: number): number {
  return mm * MM_TO_PX_RATIO;
}

export function pxToMm(px: number): number {
  return px / MM_TO_PX_RATIO;
}

/**
 * Returns dimensions in pixels for standard A4
 * Width: 210mm (~793.7px)
 * Height: 297mm (~1122.5px)
 */
export const A4_WIDTH_PX = Math.round(mmToPx(210));
export const A4_HEIGHT_PX = Math.round(mmToPx(297));

/**
 * Computes usable printable content height for an A4 page,
 * excluding margins, header area, and footer area.
 */
export function getPrintableHeightPx(config: PageSetupConfig = DEFAULT_PAGE_SETUP): number {
  const marginTop = config.marginTop ?? DEFAULT_PAGE_SETUP.marginTop;
  const marginBottom = config.marginBottom ?? DEFAULT_PAGE_SETUP.marginBottom;

  const totalHeightPx = mmToPx(297);
  const marginTopPx = mmToPx(marginTop);
  const marginBottomPx = mmToPx(marginBottom);

  // Reserve ~12mm for header block and ~12mm for footer block within the page layout
  const headerHeightPx = mmToPx(12);
  const footerHeightPx = mmToPx(12);

  const usableHeight = totalHeightPx - (marginTopPx + marginBottomPx + headerHeightPx + footerHeightPx);
  return Math.max(usableHeight, 400);
}

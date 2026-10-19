/**
 * Creates DOM elements for virtual page break widgets (Decoration.widget)
 * displaying footer of previous page, gap between sheets, and header of next page.
 */

export interface PageBreakWidgetOptions {
  pageNumber: number; // Previous page number (1-indexed)
  totalPages: number; // Total number of pages
  headerLeft?: string;
  headerRight?: string;
  footerLeft?: string;
  footerRight?: string;
  spacerHeight?: number; // Optional bottom padding to push content flush to footer
}

export function createPageBreakWidget(options: PageBreakWidgetOptions): HTMLElement {
  const {
    pageNumber,
    totalPages,
    headerLeft = "",
    headerRight = "Academic Writing Coach",
    footerLeft = "Bản thảo nghiên cứu",
    footerRight = "",
    spacerHeight = 0,
  } = options;

  const wrapper = document.createElement("div");
  wrapper.className = "page-break-widget";
  wrapper.setAttribute("contenteditable", "false");
  wrapper.setAttribute("data-page-break", "true");
  wrapper.setAttribute("data-page-number", String(pageNumber));

  // 1. Bottom spacer if needed to align previous page content
  if (spacerHeight > 0) {
    const spacer = document.createElement("div");
    spacer.className = "page-break-bottom-spacer";
    spacer.style.height = `${Math.round(spacerHeight)}px`;
    wrapper.appendChild(spacer);
  }

  // 2. Footer of the previous page
  const footer = document.createElement("div");
  footer.className = "page-break-footer";

  const footerLeftSpan = document.createElement("span");
  footerLeftSpan.className = "page-break-footer-left";
  footerLeftSpan.textContent = footerLeft || "";
  footer.appendChild(footerLeftSpan);

  const footerRightSpan = document.createElement("span");
  footerRightSpan.className = "page-break-footer-right";
  footerRightSpan.textContent = footerRight || `Trang ${pageNumber} / ${totalPages}`;
  footer.appendChild(footerRightSpan);

  wrapper.appendChild(footer);

  // 3. Visual A4 gap between sheets (gray backdrop margin)
  const gap = document.createElement("div");
  gap.className = "page-break-gap";
  wrapper.appendChild(gap);

  // 4. Header of the next page (pageNumber + 1)
  const header = document.createElement("div");
  header.className = "page-break-header";

  const headerLeftSpan = document.createElement("span");
  headerLeftSpan.className = "page-break-header-left";
  headerLeftSpan.textContent = headerLeft || "";
  header.appendChild(headerLeftSpan);

  const headerRightSpan = document.createElement("span");
  headerRightSpan.className = "page-break-header-right";
  headerRightSpan.textContent = headerRight || "";
  header.appendChild(headerRightSpan);

  wrapper.appendChild(header);

  return wrapper;
}

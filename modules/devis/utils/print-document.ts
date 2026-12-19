import type { UseReactToPrintOptions } from "react-to-print";

const pageStyle = `
  @page {
    size: A4;
    margin: 10mm;

    @top-left { content: ""; }
    @top-right { content: ""; }
    @bottom-left { content: ""; }
    @bottom-right { content: ""; }
  }

  /* Use the same dimensions while laying out the iframe and while printing. */
  .document-preview.document-print-sheet {
    width: 190mm;
    max-width: none;
    height: 276mm;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }

  .document-preview.document-print-overflow {
    height: auto;
    min-height: 276mm;
  }

  @media print {
    html, body {
      margin: 0;
      padding: 0;
      background: white;
    }

    .document-print-sheet + .document-print-sheet {
      break-before: page;
    }

    .document-print-sheet:not(.document-print-overflow) {
      break-inside: avoid;
    }

    .document-print-overflow .document-closing {
      break-inside: avoid;
    }
  }
`;

function fitText(element: HTMLElement, fits: () => boolean) {
  const text = element.textContent ?? "";
  const characters = Array.from(text);
  let start = 0;
  let end = characters.length;

  while (start < end) {
    const middle = Math.ceil((start + end) / 2);
    element.textContent = characters.slice(0, middle).join("");
    if (fits()) start = middle;
    else end = middle - 1;
  }

  if (start === 0) {
    element.textContent = text;
    return null;
  }

  const prefix = characters.slice(0, start).join("");
  const wordBoundary = prefix.search(/\s\S*$/);
  const length = wordBoundary > prefix.length * 0.85 ? wordBoundary + 1 : prefix.length;
  element.textContent = text.slice(0, length);
  return text.slice(length);
}

export function paginateDocument(source: HTMLElement) {
  const header = source.querySelector<HTMLElement>(".document-header")!;
  const table = source.querySelector<HTMLTableElement>(".document-items")!;
  let notes = source.querySelector<HTMLElement>(".document-notes");
  const closing = source.querySelector<HTMLElement>(".document-closing")!;
  const footer = source.querySelector<HTMLElement>(".document-footer")!;
  const rows = Array.from(table.tBodies[0].rows);
  const sheets = source.ownerDocument.createElement("div");
  source.replaceWith(sheets);

  function addSheet() {
    const sheet = source.cloneNode(false) as HTMLElement;
    const sheetFooter = footer.cloneNode(true) as HTMLElement;
    const pageNumber = sheetFooter.querySelector(".document-page-number")!;
    pageNumber.textContent = "Page 1 / 1";
    sheet.classList.add("document-print-sheet");
    sheet.append(header.cloneNode(true), sheetFooter);
    sheets.append(sheet);
    return { sheet, footer: sheetFooter, pageNumber, rowGroup: null as HTMLTableSectionElement | null };
  }

  type Sheet = ReturnType<typeof addSheet>;

  function fits(page: Sheet) {
    return !page.sheet.classList.contains("document-print-overflow")
      && page.footer.getBoundingClientRect().bottom <= page.sheet.getBoundingClientRect().bottom + 0.25;
  }

  function ensureTable(page: Sheet) {
    if (!page.rowGroup) {
      const sheetTable = table.cloneNode(false) as HTMLTableElement;
      for (const child of Array.from(table.children)) {
        if (child.tagName !== "TBODY") sheetTable.append(child.cloneNode(true));
      }
      page.rowGroup = sheetTable.createTBody();
      page.sheet.insertBefore(sheetTable, page.sheet.children[1]);
    }
    return page.rowGroup;
  }

  function removeEmptyTable(page: Sheet) {
    if (page.rowGroup?.rows.length === 0) {
      page.rowGroup.parentElement?.remove();
      page.rowGroup = null;
    }
  }

  const pages = [addSheet()];
  let page = pages[0];
  function nextSheet() {
    const next = addSheet();
    pages.push(next);
    return next;
  }

  // Pack complete rows and repeat the column headings wherever items continue.
  ensureTable(page);
  for (const itemRow of rows) {
    let row = itemRow;
    const rowGroup = ensureTable(page);
    rowGroup.append(row);
    if (!fits(page) && rowGroup.rows.length > 1) {
      page = nextSheet();
      ensureTable(page).append(row);
    }

    while (!fits(page)) {
      const remaining = fitText(row.cells[0], () => fits(page));
      if (remaining === null) {
        page.sheet.classList.add("document-print-overflow");
        break;
      }
      if (!remaining) break;
      page = nextSheet();
      row = row.cloneNode(true) as HTMLTableRowElement;
      row.cells[0].textContent = remaining;
      for (const cell of Array.from(row.cells).slice(1)) cell.textContent = "";
      ensureTable(page).append(row);
    }
  }

  if (notes) {
    page.footer.before(notes);
    const notesHeight = notes.getBoundingClientRect().height;
    const gap = parseFloat(source.ownerDocument.defaultView!.getComputedStyle(page.sheet).rowGap);
    const bodyHeight = page.sheet.getBoundingClientRect().bottom
      - page.sheet.firstElementChild!.getBoundingClientRect().bottom
      - page.footer.getBoundingClientRect().height
      - 2 * gap;
    if (!fits(page) && page.rowGroup?.rows.length && notesHeight <= bodyHeight) {
      page = nextSheet();
      page.footer.before(notes);
    }
    while (!fits(page)) {
      const remaining = fitText(notes.querySelector("p")!, () => fits(page));
      if (remaining === null) {
        if (page.rowGroup?.rows.length) {
          page = nextSheet();
          page.footer.before(notes);
          continue;
        }
        page.sheet.classList.add("document-print-overflow");
        break;
      }
      if (!remaining) break;
      page = nextSheet();
      notes = notes.cloneNode(true) as HTMLElement;
      notes.querySelector("p")!.textContent = remaining;
      page.footer.before(notes);
    }
  }

  page.footer.before(closing);
  if (!fits(page)) {
    const previous = page;
    page = nextSheet();
    page.footer.before(closing);

    // Keep the notes with the totals when they fit together.
    if (notes?.parentElement === previous.sheet) {
      closing.before(notes);
      if (!fits(page)) previous.footer.before(notes);
    }
  }

  // A closing page can usually carry the last line item as well.
  const previous = pages[pages.length - 2];
  if (previous && !page.rowGroup?.rows.length && !previous.sheet.querySelector(".document-notes")) {
    const lastRow = previous.rowGroup?.lastElementChild;
    if (lastRow) {
      ensureTable(page).append(lastRow);
      if (!fits(page)) previous.rowGroup?.append(lastRow);
      removeEmptyTable(page);
      removeEmptyTable(previous);
    }
    if (previous.sheet.children.length === 2) {
      previous.sheet.remove();
      pages.splice(pages.indexOf(previous), 1);
    }
  }
  if (!fits(page)) page.sheet.classList.add("document-print-overflow");

  const usesNativeBreaks = pages.some(({ sheet }) => sheet.classList.contains("document-print-overflow"));
  pages.forEach(({ pageNumber }, index) => {
    pageNumber.textContent = usesNativeBreaks ? "" : `Page ${index + 1} / ${pages.length}`;
  });
}

export const documentPrintOptions = {
  pageStyle,
  async print(iframe) {
    const printDocument = iframe.contentDocument;
    if (!printDocument) return;
    const source = printDocument.querySelector<HTMLElement>(".document-preview");
    if (source) {
      await printDocument.fonts.ready;
      paginateDocument(source);
      // Each repeated header has its own image element after pagination.
      const images = Array.from(printDocument.querySelectorAll<HTMLImageElement>(".document-print-sheet img"));
      await Promise.allSettled(images.map((image) => image.decode()));
    }
    iframe.contentWindow?.print();
  },
} satisfies UseReactToPrintOptions;

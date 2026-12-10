export const devisPrintPageStyle = `
  @page {
    size: A4;
    margin: 10mm;

    /* Override the browser's automatic print header and footer. */
    @top-left {
      content: "";
    }

    @bottom-left {
      content: "";
    }
  }

  @media print {
    html,
    body {
      margin: 0;
      padding: 0;
      background: white;
    }

    .devis-print-page {
      display: table;
      table-layout: fixed;
      width: 100%;
      min-height: 0;
      max-width: none;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }

    /* The repeating table footer reserves room for the fixed footer on each page. */
    .devis-print-footer-space {
      display: table-footer-group;
      break-inside: avoid;
      visibility: hidden;
    }

    .devis-print-footer {
      position: fixed;
      inset-inline: 0;
      bottom: 0;
    }
  }
`

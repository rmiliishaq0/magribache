"use client";

import type { RefObject } from "react";
import { parseISO } from "date-fns";
import Image from "next/image";
import { toWords } from "to-words";
import { paymentMethods } from "@/modules/devis/constants/options-to-frensh";
import type { DocumentSettings } from "@/modules/settings/types";
import { readSettings } from "@/modules/settings/utils/read-settings";
import { visualAssetSource } from "@/modules/settings/utils/visual-asset-source";
import { useAuthStore } from "@/stores/auth-store";
import "./document-preview.css";

type DocumentValues = {
  items?: {
    product?: string;
    article?: string;
    quantity?: number;
    unitPrice?: number;
    tax?: number;
  }[];
  documentDate?: Date | string;
  devisDate?: string;
  validUntil?: Date | string;
  dateValidite?: string;
  devise?: "MAD" | "EUR" | "USD";
  paymentMethod?: string;
  chequeNum?: string;
  bank?: string;
  notes?: string;
};

export interface DocumentPreviewProps {
  form: { watch: () => DocumentValues };
  name: string;
  email: string;
  phone: string;
  isFacture: boolean;
  docNumber?: string | null;
  clientRefrence?: string;
  previewRef?: RefObject<HTMLElement | null>;
}

const defaultSettings: DocumentSettings = {
  priceMode: "ht",
  totalHtLabel: "Total HT",
  totalVatLabel: "Total TVA",
  netLabel: "Net à payer (TTC)",
  amountPrefix: "",
  paymentTerms: "",
  footer: "",
};

const dateFormat = new Intl.DateTimeFormat("fr-MA", { dateStyle: "short" });
const amountFormat = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function displayDate(value?: Date | string) {
  const date = typeof value === "string" ? parseISO(value) : value;
  return date && !Number.isNaN(date.valueOf()) ? dateFormat.format(date) : null;
}

export default function DocPreview({
  name,
  email,
  phone,
  form,
  isFacture,
  docNumber,
  clientRefrence,
  previewRef,
}: DocumentPreviewProps) {
  const company = useAuthStore();
  const settings = readSettings(company.documentSettings, defaultSettings);
  const values = form.watch();
  const currency = values.devise ?? company.currency ?? "MAD";
  const vatRate = company.tva ?? 20;
  const showTtc = settings.priceMode === "ttc";
  const priceBasis = showTtc ? "TTC" : "HT";
  const rows = (values.items ?? []).map((item) => {
    const quantity = item.quantity ?? 0;
    const price = item.unitPrice ?? 0;
    const rate = isFacture ? (item.tax ?? vatRate) : vatRate;
    const lineSubtotal = quantity * price;
    const lineTax = (lineSubtotal * rate) / 100;

    return {
      label: item.product || item.article || "Article",
      quantity,
      rate,
      unitPrice: showTtc ? price * (1 + rate / 100) : price,
      lineTotal: showTtc ? lineSubtotal + lineTax : lineSubtotal,
      lineSubtotal,
      lineTax,
    };
  });
  const subtotal = Number(rows.reduce((sum, row) => sum + row.lineSubtotal, 0).toFixed(2));
  const tax = Number(rows.reduce((sum, row) => sum + row.lineTax, 0).toFixed(2));
  const total = subtotal + tax;
  const amountInWords = toWords(total.toFixed(2), {
    localeCode: currency === "EUR" ? "fr-FR" : "fr-MA",
    currency: true,
    ...(currency === "USD" && {
      currencyOptions: {
        name: "Dollar américain",
        plural: "Dollars américains",
        symbol: "$",
        fractionalUnit: { name: "Cent", plural: "Cents", symbol: "" },
      },
    }),
  });
  const writtenAmount = amountInWords.charAt(0) + amountInWords.slice(1).toLocaleLowerCase("fr");
  const netLabel = settings.netLabel || defaultSettings.netLabel;
  const paymentMethod = paymentMethods[values.paymentMethod as keyof typeof paymentMethods];
  const chequeDetails = values.paymentMethod === "check"
    ? [values.chequeNum && `N° ${values.chequeNum}`, values.bank].filter(Boolean).join(" · ")
    : "";
  const accent = company.titlesColor || "#1f2937";
  const logo = visualAssetSource(company.logo);
  const signature = visualAssetSource(company.signature);
  const footerText = settings.footer || company.footerText || "Merci pour votre confiance.";

  return (
    <div className="sticky top-4 w-full">
      <article ref={previewRef} className="document-preview">
        <header className="document-header">
          <div className="document-issuer">
            {logo && (
              <Image
                src={logo}
                width={320}
                height={112}
                unoptimized
                loading="eager"
                alt="Logo"
                className="document-logo"
              />
            )}
            {company.name && <strong>{company.name}</strong>}
            {company.address && <p>{company.address}</p>}
            {(company.phone || company.email) && (
              <p>{[company.phone, company.email].filter(Boolean).join(" · ")}</p>
            )}
            {company.website && <p>{company.website}</p>}
          </div>

          <div className="document-reference">
            <h1 style={{ color: accent }}>{isFacture ? "FACTURE" : "DEVIS"}</h1>
            <strong>{docNumber || (isFacture ? "FAC-2026-0001" : "DEV-2026-0001")}</strong>
            <p>Date : {displayDate(values.documentDate ?? values.devisDate ?? new Date()) || "—"}</p>
            {!isFacture && (
              <p>Validité : {displayDate(values.validUntil ?? values.dateValidite) || "Indéterminée"}</p>
            )}
          </div>

          <div className="document-recipient">
            <div>
              <p className="document-label">{clientRefrence?.startsWith("CL") ? "Client" : "Prospect"}</p>
              <strong dir="auto">{name || "Nom du client"}</strong>
              {(phone || email) && <p>{[phone, email].filter(Boolean).join(" · ")}</p>}
            </div>
            {paymentMethod && (
              <div className="document-payment">
                <p className="document-label">Mode de paiement</p>
                <p>{paymentMethod}{chequeDetails && ` (${chequeDetails})`}</p>
              </div>
            )}
          </div>
        </header>

        <table className="document-items">
          <colgroup>
            <col className="document-item-description" />
            <col className="document-item-quantity" />
            <col className="document-item-price" />
            <col className="document-item-vat" />
            <col className="document-item-total" />
          </colgroup>
          <thead style={{
            backgroundColor: company.tableBgColor || "#eef0f2",
            color: company.tableFontColor || "#1f2937",
          }}>
            <tr>
              <th scope="col">Désignation</th>
              <th scope="col">Qté</th>
              <th scope="col">P.U. {priceBasis}</th>
              <th scope="col">TVA</th>
              <th scope="col">Total {priceBasis}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                <td dir="auto">{row.label}</td>
                <td>{row.quantity}</td>
                <td>{amountFormat.format(row.unitPrice)} {currency}</td>
                <td>{row.rate} %</td>
                <td>{amountFormat.format(row.lineTotal)} {currency}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {values.notes?.trim() && (
          <section className="document-notes">
            <h2 className="document-label">Notes</h2>
            <p dir="auto">{values.notes}</p>
          </section>
        )}

        <section className="document-closing">
          <div className="document-summary">
            <div className="document-conditions">
              <div className="document-amount-words" style={{ borderColor: accent }}>
                <p className="document-label">
                  {settings.amountPrefix || (isFacture
                    ? "Arrêtée la présente facture à la somme de"
                    : "Arrêté le présent devis à la somme de")}
                </p>
                <p>{writtenAmount}</p>
              </div>
              {settings.paymentTerms?.trim() && (
                <p className="document-terms">{settings.paymentTerms}</p>
              )}
            </div>
            <dl className="document-totals">
              <div>
                <dt>{settings.totalHtLabel || defaultSettings.totalHtLabel}</dt>
                <dd>{amountFormat.format(subtotal)} {currency}</dd>
              </div>
              <div>
                <dt>{settings.totalVatLabel || defaultSettings.totalVatLabel}{!isFacture && ` (${vatRate} %)`}</dt>
                <dd>{amountFormat.format(tax)} {currency}</dd>
              </div>
              <div className="document-net" style={{ color: accent }}>
                <dt>{netLabel}{!/\bTTC\b/i.test(netLabel) && " (TTC)"}</dt>
                <dd>{amountFormat.format(total)} {currency}</dd>
              </div>
            </dl>
          </div>

          <div className="document-signature">
            <h2>Signature et cachet de l’entreprise</h2>
            {signature && (
              <Image
                src={signature}
                width={360}
                height={168}
                unoptimized
                loading="eager"
                alt="Signature et cachet de l’entreprise"
                className="document-stamp"
              />
            )}
          </div>
        </section>

        <footer className="document-footer">
          <p>{footerText}</p>
          <span className="document-page-number" />
        </footer>
      </article>
    </div>
  );
}

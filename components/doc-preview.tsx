"use client";

import DevisPreview, { type DocumentPreviewProps } from "@/modules/devis/components/doc-preview";

export default function DocPreview(props: DocumentPreviewProps) {
  return (
    <DevisPreview
      {...props}
      docNumber={props.docNumber ?? null}
      clientRefrence={props.clientRefrence ?? "CL"}
    />
  );
}

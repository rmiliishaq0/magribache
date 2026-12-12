import { crmSchema } from "@/modules/crm/schemas/prospect";
import { createLead } from "@/modules/crm/services/create-lead";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCorsHeaders } from "../cors";

const quoteSchema = z.object({
  fullName: z.string().trim().min(1).max(200),
  phone: z.string().regex(/^[0-9]{10}$/),
  email: crmSchema.shape.email,
  activity: z.enum([
    "Stockage d’eau",
    "Réserve incendie",
    "Agriculture et irrigation",
    "Industrie et BTP",
    "Autre projet sur mesure",
  ]),
  capacity: z.enum([
    "À déterminer avec Magribache",
    "1 à 10 m³",
    "10 à 30 m³",
    "30 à 50 m³",
    "50 à 100 m³",
    "Plus de 100 m³",
  ]),
  site_web: z.literal("").optional(),
});

export async function OPTIONS(req: Request) {
  const headers = getCorsHeaders(req, "website");
  return new NextResponse(null, {
    status: headers.has("Access-Control-Allow-Origin") ? 204 : 403,
    headers,
  });
}

export async function POST(req: Request) {
  const headers = getCorsHeaders(req, "website");
  if (!headers.has("Access-Control-Allow-Origin")) {
    return NextResponse.json({ success: false, message: "Origine refusée." }, { status: 403, headers });
  }

  const contentType = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return NextResponse.json({ success: false, message: "Format invalide." }, { status: 415, headers });
  }

  const parsed = quoteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Veuillez vérifier les champs du formulaire." },
      { status: 400, headers }
    );
  }

  const { fullName, phone, email, activity, capacity } = parsed.data;
  try {
    const result = await createLead({
      fullName, phone, email, activity,
      notes: `Capacité recherchée : ${capacity}`,
      source: "WEBSITE",
      status: "NEW",
      priority: "MEDIUM",
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: "Une demande existe déjà avec ces coordonnées." },
        { status: 409, headers }
      );
    }

    return NextResponse.json(
      { success: true, message: "Votre demande a bien été envoyée." },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Échec de la création du prospect", error);
    return NextResponse.json(
      { success: false, message: "Veuillez réessayer dans quelques instants." },
      { status: 500, headers }
    );
  }
}

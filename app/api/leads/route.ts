import { crmSchema } from "@/modules/crm/schemas/prospect";
import { createLead } from "@/modules/crm/services/create-lead";
import { NextResponse } from "next/server";
import { getCorsHeaders } from "./cors";

export async function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(req, "crm") });
}

export async function POST(req: Request) {
  const headers = getCorsHeaders(req, "crm");
  const secret = process.env.CRM_API_KEY;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  }

  const parsed = crmSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Données invalides" },
      { status: 400, headers }
    );
  }

  try {
    const result = await createLead(parsed.data);
    return NextResponse.json(result, { status: result.success ? 201 : 409, headers });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Une erreur s'est produite" }, { status: 500, headers });
  }
}

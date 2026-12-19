import type { z } from "zod";
import type { crmSchema } from "../schemas/prospect";
import { prospectRepository } from "../repositories/prospect.repositories";

export async function createLead(data: z.infer<typeof crmSchema>) {
  if (data.email && await prospectRepository.findByEmail(data.email)) {
    return { success: false, message: "L'adresse e-mail existe déjà." } as const;
  }
  if (data.phone && await prospectRepository.findByPhone(data.phone)) {
    return { success: false, message: "Le téléphone existe déjà." } as const;
  }
  if (data.whatsapp && await prospectRepository.findByWhatsapp(data.whatsapp)) {
    return { success: false, message: "WhatsApp existe déjà." } as const;
  }

  const last = await prospectRepository.getLast();
  const prospect = await prospectRepository.create({
    ...data,
    reference: `PR-${new Date().getFullYear()}-${last?.id || 0}`,
    email: data.email || null,
    phone: data.phone || null,
    whatsapp: data.whatsapp || null,
  });

  return { success: true, message: "Partenaire créé", prospect } as const;
}

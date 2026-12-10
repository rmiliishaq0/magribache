import { prospectRepository } from "@/modules/crm/repositories/prospect.repositories";
import { crmSchema } from "@/modules/crm/schemas/prospect";
import { NextRequest, NextResponse } from "next/server";



export async function POST(req: NextRequest) {
    try{
        const apiKey = req.headers.get("authorization");
        const secret = process.env.CRM_API_KEY;

        if (!secret || apiKey !== `Bearer ${secret}`) {
            return NextResponse.json(
            { error: "Unauthorized" },
            { status: 401 }
            );
        }

        const body = await req.json();

        const {success,data:parsedData} = crmSchema.safeParse(body)

        if(!success){
            return {
          success: false,
          message: "Données invalides",
        };
        }


        if(parsedData.email){
          const email = await prospectRepository.findByEmail(parsedData.email)
          if(email){
            return {
              success:false,
              message:"L'adresse e-mail existe déjà."
            }
          }
        }
        if(parsedData.phone){
          const phone = await prospectRepository.findByPhone(parsedData.phone)
          if(phone){
            return {
              success:false,
              message:"Le téléphone existe déjà."
            }
          }
        }

        if(parsedData.whatsapp){
          const whatsapp = await prospectRepository.findByPhone(parsedData.whatsapp)
          if(whatsapp){
            return {
              success:false,
              message:"WhatsApp existe déjà."
            }
          }
        }
        const last = await prospectRepository.getLast()
        const reference = `PR-${new Date().getFullYear()}-${last?.id || 0}`

        const prospect = await prospectRepository.create({reference,...parsedData,email: parsedData.email || null,phone:parsedData.phone || null, whatsapp:parsedData.whatsapp || null})

         return {
            success: true,
            message: "Partenaire créé",
            prospect,
        };
    }catch(err){
        console.log(err)
        return Response.json({message:"Une erreur s'est produite"},{status:500})
    }
}
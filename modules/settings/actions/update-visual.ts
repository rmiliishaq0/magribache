"use server"

import { settingsService } from "../services/settings.service"
import { visualSchema } from "../schamas/settings";
import z from "zod";
import { uploadFile } from "@/lib/save-file";


const visualSchemaWithEmail = visualSchema.extend({
    email:z.email()
})

type VisualSchemaWithEmail = z.infer<typeof visualSchemaWithEmail>

export async function updateVisual(data:VisualSchemaWithEmail){
    return settingsService.updateInfo(data)
} 
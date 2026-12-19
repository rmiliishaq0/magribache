
import { Field, FieldLabel } from "@/components/ui/field";
import type { useForm } from "react-hook-form";
import { visualSchema } from "../schamas/settings";
import z from "zod";
import Image from "next/image";
import { CldUploadWidget } from "next-cloudinary";
import { visualAssetSource } from "../utils/visual-asset-source";


type VisualValues = z.infer<typeof visualSchema>;

export type UploadedImage = {
  url: string;
  publicId: string;
};

export default function UploadBox({
  name,
  label,
  hint,
  icon,
  form,
  value,
  onChange,
}: {
  name: "logo" | "watermark" | "signature";
  label: string;
  hint: string;
  icon: React.ReactNode;
  logo?:string;
  value: UploadedImage | null;
  onChange: (image: UploadedImage | null) => void;
  form: ReturnType<typeof useForm<VisualValues>>;
}) {
  const source = visualAssetSource(value?.url || value?.publicId);

  return (
    <CldUploadWidget
        uploadPreset="image_upload"
        options={{
          multiple: false,
          maxFiles: 1,
          maxFileSize: 2000000,
          resourceType: "image",
          clientAllowedFormats: ["jpg", "jpeg", "png", "webp"],
          sources: ["local"],
          croppingAspectRatio: 1,
          singleUploadAutoClose: true,
        }}
        onSuccess={(result) => {
          const info = result.info;

          if (!info || typeof info === "string") return;
form.setValue(name, info.secure_url)
 onChange({
            url: info.secure_url,
            publicId: info.public_id,
          });
        }}
      >
        {({ open, isLoading }) => (
          <section className="min-w-0 w-full max-w-full overflow-hidden rounded-xl border border-slate-200 p-3" onClick={() => !isLoading && open?.()}>
            <h2 className="min-w-0 truncate text-[10px] font-bold text-slate-800">
              {label}
            </h2>

            <p className="mt-1 min-w-0 h-7 max-w-full text-[8px] leading-3 text-slate-500">
              {hint}
            </p>

                  <Field className="min-w-0 max-w-full">
                    <FieldLabel
                      htmlFor={name}
                      className="mt-3 flex h-24 w-full min-w-0 max-w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-dashed border-primary/40 bg-primary/5 text-primary"
                    >
                      {source ?
                        <Image
                          src={source}
                          width={200}
                          height={200}
                          unoptimized
                          alt={name}
                          className={"h-full w-full object-contain"} />
        
                        :
                        <>
                        <span className="shrink-0">{icon}</span>

                      <span className="max-w-full truncate text-[9px] font-semibold">
                        Importer le fichier
                      </span>

                      <span className="max-w-full truncate text-[8px] font-normal text-slate-400">
                        PNG transparent recommandé
                      </span>
                      </>
            
                      }
                    </FieldLabel>               
                  </Field>
            </section>
        )}
      </CldUploadWidget>

  );
}

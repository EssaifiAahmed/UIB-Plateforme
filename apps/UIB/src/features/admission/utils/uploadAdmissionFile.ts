import { erpApi } from "@/lib/erpApi";

const FIVE_MB = 5 * 1024 * 1024;

export const firstFileFrom = (value: unknown): File | null => {
  if (!value) return null;
  if (value instanceof File) return value;
  if (value instanceof FileList) return value.item(0);
  if (Array.isArray(value) && value[0] instanceof File) return value[0];
  return null;
};

export const uploadAdmissionFile = async (value: unknown): Promise<string | undefined> => {
  const file = firstFileFrom(value);
  if (!file) return undefined;

  if (file.type === "application/pdf" && file.size > FIVE_MB) {
    throw new Error("Le fichier PDF ne doit pas dépasser 5 Mo.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const { data } = await erpApi.post("/files/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return data?.url;
};

import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(1, "Tên không được để trống"),
  vatRate: z.number().optional(),
  ptncnRate: z.number().optional(),
});

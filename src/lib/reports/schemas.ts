import { z } from "zod";

import { reportDetailsMaxLength } from "@/lib/reports/config";
import { reportReasons } from "@/lib/reports/reasons";

export const reportFormSchema = z
  .object({
    reason: z.enum(reportReasons, "Elige un motivo."),
    details: z
      .string()
      .trim()
      .max(
        reportDetailsMaxLength,
        `El motivo no puede superar los ${reportDetailsMaxLength} caracteres.`,
      ),
  })
  .refine((report) => report.reason !== "other" || report.details !== "", {
    message: "Cuéntanos el motivo.",
    path: ["details"],
  });

export type ReportForm = z.infer<typeof reportFormSchema>;

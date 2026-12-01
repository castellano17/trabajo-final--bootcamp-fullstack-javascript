export const reportReasons = [
  "spam",
  "offensive",
  "off_topic",
  "false_information",
  "other",
] as const;

export type ReportReason = (typeof reportReasons)[number];

export const reportReasonLabels: Record<ReportReason, string> = {
  spam: "Spam o publicidad",
  offensive: "Lenguaje ofensivo",
  off_topic: "No habla del lugar",
  false_information: "Información falsa",
  other: "Otro",
};

export function reportReasonText({
  reason,
  details,
}: {
  reason: ReportReason;
  details: string;
}): string {
  return reason === "other"
    ? `${reportReasonLabels.other}: ${details}`
    : reportReasonLabels[reason];
}

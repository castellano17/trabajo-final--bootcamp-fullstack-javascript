import { reviewPhotoMaxCount } from "@/lib/reviews/config";

export const tooManyPhotosMessage = `Una reseña puede tener hasta ${reviewPhotoMaxCount} fotos.`;

export const tooLargePhotoMessage = "Cada foto puede pesar hasta 2 MB.";

export const failedVoteMessage =
  "No pudimos guardar tu voto. Inténtalo de nuevo.";

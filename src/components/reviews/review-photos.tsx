"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { ReviewPhotoGallery } from "@/components/reviews/review-photo-gallery";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type ReviewPhoto = { id: string; url: string };

type ReviewPhotosProps = {
  photos: ReviewPhoto[];
  authorName: string;
};

export function ReviewPhotos({ photos, authorName }: ReviewPhotosProps) {
  const [openedPhotoIndex, setOpenedPhotoIndex] = useState<number | null>(null);
  const lastOpenedPhotoIndex = useRef(0);
  const thumbnailButtons = useRef<(HTMLButtonElement | null)[]>([]);

  if (photos.length === 0) {
    return null;
  }

  function openGallery(photoIndex: number) {
    lastOpenedPhotoIndex.current = photoIndex;
    setOpenedPhotoIndex(photoIndex);
  }

  function returnFocusToThumbnail(event: Event) {
    event.preventDefault();
    thumbnailButtons.current[lastOpenedPhotoIndex.current]?.focus();
  }

  return (
    <>
      <ul
        aria-label={`Fotos de la reseña de ${authorName}`}
        className="flex flex-wrap gap-2 px-5 pb-5"
      >
        {photos.map((photo, photoIndex) => (
          <li key={photo.id}>
            <button
              type="button"
              ref={(button) => {
                thumbnailButtons.current[photoIndex] = button;
              }}
              onClick={() => openGallery(photoIndex)}
              className="relative block size-20 overflow-hidden rounded-lg bg-muted ring-1 ring-foreground/10 transition-opacity outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-24"
            >
              <Image
                src={photo.url}
                alt={`Foto ${photoIndex + 1} de la reseña de ${authorName}`}
                fill
                unoptimized
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <Dialog
        open={openedPhotoIndex !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setOpenedPhotoIndex(null);
          }
        }}
      >
        <DialogContent
          className="gap-3 p-3 sm:max-w-3xl"
          onCloseAutoFocus={returnFocusToThumbnail}
        >
          <DialogTitle className="sr-only">
            Fotos de la reseña de {authorName}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Fotos en tamaño grande. Usa las flechas para pasar de una a otra.
          </DialogDescription>
          {openedPhotoIndex !== null && (
            <ReviewPhotoGallery
              photos={photos}
              authorName={authorName}
              startIndex={openedPhotoIndex}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

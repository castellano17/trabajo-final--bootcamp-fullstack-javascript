"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "cn";

type ReviewPhoto = { id: string; url: string };

type ReviewPhotoGalleryProps = {
  photos: ReviewPhoto[];
  authorName: string;
  startIndex: number;
};

function photoLabel(authorName: string, photoIndex: number): string {
  return `Foto ${photoIndex + 1} de la reseña de ${authorName}`;
}

function LargePhoto({ photo, label }: { photo: ReviewPhoto; label: string }) {
  return (
    <div className="relative h-[70vh] w-full overflow-hidden rounded-lg bg-muted">
      <Image
        src={photo.url}
        alt={label}
        fill
        unoptimized
        className="object-contain"
      />
    </div>
  );
}

function useSelectedPhoto(api: CarouselApi | undefined, startIndex: number) {
  const [selectedIndex, setSelectedIndex] = useState(startIndex);

  useEffect(() => {
    if (!api) {
      return;
    }
    function syncSelectedPhoto(carousel: NonNullable<CarouselApi>) {
      setSelectedIndex(carousel.selectedScrollSnap());
    }
    api.on("select", syncSelectedPhoto);
    return () => {
      api.off("select", syncSelectedPhoto);
    };
  }, [api]);

  return selectedIndex;
}

function useArrowKeys(api: CarouselApi | undefined) {
  useEffect(() => {
    if (!api) {
      return;
    }
    function movePhoto(event: KeyboardEvent) {
      if (event.defaultPrevented || !api) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        api.scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        api.scrollNext();
      }
    }
    document.addEventListener("keydown", movePhoto);
    return () => document.removeEventListener("keydown", movePhoto);
  }, [api]);
}

function PhotoCarousel({
  photos,
  authorName,
  startIndex,
}: ReviewPhotoGalleryProps) {
  const [api, setApi] = useState<CarouselApi>();
  const selectedIndex = useSelectedPhoto(api, startIndex);
  useArrowKeys(api);

  return (
    <Carousel
      setApi={setApi}
      opts={{ startIndex, loop: false }}
      aria-label={`Fotos de la reseña de ${authorName}`}
      className="grid gap-3"
    >
      <CarouselContent>
        {photos.map((photo, photoIndex) => (
          <CarouselItem key={photo.id}>
            <LargePhoto
              photo={photo}
              label={photoLabel(authorName, photoIndex)}
            />
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="flex items-center justify-between gap-3">
        <CarouselPrevious
          aria-label="Foto anterior"
          className="static inset-auto my-0"
        />
        <p aria-live="polite" className="text-sm text-muted-foreground">
          Foto {selectedIndex + 1} de {photos.length}
        </p>
        <CarouselNext
          aria-label="Foto siguiente"
          className="static inset-auto my-0"
        />
      </div>
      <ul className="flex justify-center gap-2">
        {photos.map((photo, photoIndex) => {
          const isSelected = photoIndex === selectedIndex;
          return (
            <li key={photo.id}>
              <button
                type="button"
                aria-label={`Ver foto ${photoIndex + 1}`}
                aria-current={isSelected ? "true" : undefined}
                onClick={() => api?.scrollTo(photoIndex)}
                className={cn(
                  "relative block size-14 overflow-hidden rounded-md bg-muted ring-1 ring-foreground/10 transition-opacity outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  isSelected
                    ? "ring-2 ring-primary"
                    : "opacity-60 hover:opacity-100",
                )}
              >
                <Image
                  src={photo.url}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </Carousel>
  );
}

export function ReviewPhotoGallery({
  photos,
  authorName,
  startIndex,
}: ReviewPhotoGalleryProps) {
  const [onlyPhoto] = photos;
  if (photos.length === 1 && onlyPhoto) {
    return <LargePhoto photo={onlyPhoto} label={photoLabel(authorName, 0)} />;
  }

  return (
    <PhotoCarousel
      photos={photos}
      authorName={authorName}
      startIndex={startIndex}
    />
  );
}

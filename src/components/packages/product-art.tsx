import Image from "next/image";
import type { PackageProduct } from "@/lib/types";
import { cn } from "@/lib/utils";

export const productImages: Record<PackageProduct, { src: string; width: number; height: number }> = {
  filter: { src: "/products/vita-filter.webp", width: 756, height: 1100 },
  camera: { src: "/products/alarco-camera.webp", width: 498, height: 800 },
};

/** Product photo on a transparent background. `alt` comes from the translations. */
export function ProductImage({
  product,
  alt,
  className,
  priority,
  sizes = "(min-width: 1024px) 320px, 60vw",
}: {
  product: PackageProduct;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const image = productImages[product];
  return (
    <Image
      src={image.src}
      width={image.width}
      height={image.height}
      alt={alt}
      priority={priority}
      sizes={sizes}
      className={cn("h-full w-auto object-contain drop-shadow-xl", className)}
    />
  );
}

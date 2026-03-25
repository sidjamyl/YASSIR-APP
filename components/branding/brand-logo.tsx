import Image, { type ImageProps } from "next/image";

import { branding } from "@/lib/branding";

type BrandLogoProps = Omit<ImageProps, "src" | "alt">;

export function BrandLogo(props: BrandLogoProps) {
  return <Image src={branding.logoPath} alt={branding.logoAlt} {...props} />;
}

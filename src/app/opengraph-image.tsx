// The link preview for the homepage.

import { defaultImage, OG_SIZE } from "@/lib/og";
import { APP_NAME, TAGLINE } from "@/lib/site";

export const alt = `${APP_NAME}: ${TAGLINE}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return defaultImage();
}

import { shareCard } from "@/components/share-card";

export const alt = "peptides.website — public records of websites that sell peptides";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return shareCard();
}

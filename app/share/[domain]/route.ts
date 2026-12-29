import { shareCard } from "@/components/share-card";
import { getRecords } from "@/lib/records";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getRecords(undefined, false).map(({ domain }) => ({ domain }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ domain: string }> }) {
  const { domain } = await params;
  const record = getRecords(undefined, false).find((item) => item.domain === domain);
  if (!record) return new Response(null, { status: 404 });
  return shareCard(record);
}

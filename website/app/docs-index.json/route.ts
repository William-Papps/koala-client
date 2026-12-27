import { getDocs, sectionIndex } from "@/components/docs-data";

export const dynamic = "force-static";

export async function GET() {
  return Response.json(sectionIndex(await getDocs()));
}

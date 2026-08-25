import { RegionScreen } from "@/components/screens/RegionScreen";

export default async function Page({ params }: { params: Promise<{ regionId: string }> }) {
  const { regionId } = await params;
  return <RegionScreen regionId={decodeURIComponent(regionId)} />;
}

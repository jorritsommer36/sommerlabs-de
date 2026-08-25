import { PlateDetailScreen } from "@/components/screens/PlateDetailScreen";

export default async function Page({ params }: { params: Promise<{ codeId: string }> }) {
  const { codeId } = await params;
  return <PlateDetailScreen codeId={decodeURIComponent(codeId)} />;
}

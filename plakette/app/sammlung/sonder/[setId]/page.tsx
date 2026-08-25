import { SpecialSetScreen } from "@/components/screens/SpecialSetScreen";

export default async function Page({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  return <SpecialSetScreen setId={decodeURIComponent(setId)} />;
}

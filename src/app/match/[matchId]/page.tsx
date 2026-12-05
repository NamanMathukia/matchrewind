import { notFound } from "next/navigation";
import { replayProvider } from "@/data/replays";
import { Dashboard } from "@/components/dashboard";
export function generateStaticParams() {
  return replayProvider.list().map((match) => ({ matchId: match.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  return {
    title:
      replayProvider.get((await params).matchId)?.info.title ?? "Match replay",
  };
}
export default async function MatchPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const match = replayProvider.get((await params).matchId);
  if (!match) notFound();
  const { info } = match;
  return (
    <Dashboard
      key={info.id}
      info={info}
      initial={match.chase.slice(0, info.initial)}
    />
  );
}

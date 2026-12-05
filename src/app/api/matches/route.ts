import { replayProvider } from "@/data/replays";
export function GET() {
  return Response.json({
    mode: "historical-replay",
    matches: replayProvider.list(),
  });
}

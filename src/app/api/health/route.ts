import { isGeminiConfigured } from "@/lib/gemini";
export function GET() {
  return Response.json(
    { status: "ok", geminiConfigured: isGeminiConfigured() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

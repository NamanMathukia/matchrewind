"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap section">
      <h1>Replay interrupted</h1>
      <p>Reload the page content and try again.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
export default function NotFound() {
  return (
    <div className="wrap section">
      <h1>Replay not found</h1>
      <p>Choose one of the available T20 fixtures.</p>
      <Link href="/#matches" className={buttonVariants()}>
        Browse matches
      </Link>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Rewind, ArrowUpRight } from "lucide-react";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MatchRewind AI · Cricket catch-up",
    template: "%s · MatchRewind AI",
  },
  description:
    "Catch up on the cricket you missed with ball-by-ball replays and personalised match analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <header className="topbar">
          <div className="wrap topbar-inner">
            <Link href="/" className="brand" aria-label="MatchRewind AI home">
              <span className="brand-icon">
                <Rewind size={19} fill="currentColor" />
              </span>
              MatchRewind<span className="brand-ai">AI</span>
            </Link>
            <nav aria-label="Main navigation">
              <Link href="/#matches">Match centre</Link>
              <Link href="/about">
                Methodology <ArrowUpRight size={13} />
              </Link>
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="footer">
          <div className="wrap footer-inner">
            <Link href="/" className="brand">
              <Rewind size={17} /> MatchRewind{" "}
              <span className="brand-ai">AI</span>
            </Link>
            <p>Independent cricket replay project</p>
            <Link href="/about">
              About & methodology <ArrowUpRight size={14} />
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}

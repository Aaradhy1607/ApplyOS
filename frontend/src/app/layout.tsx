import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "ApplyOS — AI Job Application Operating System",
  description:
    "Profile Vault, Gemini AI Resume Tailoring, PDF Generation, Application Tracker, and Chrome Auto-Filler.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

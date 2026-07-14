import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Bajaj SOC Command Center",
  description: "Security operations dashboard for incident monitoring and response.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

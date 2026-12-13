import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ttgen",
  description: "Timetable Generator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

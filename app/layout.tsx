import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Living Earth — Environmental Data Explorer",
  description:
    "Live global environmental data, Earth Overshoot Day timeline, and an interactive projection of a world that followed environmental protection measures.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

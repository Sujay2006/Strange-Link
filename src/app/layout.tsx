import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#06080e",
};

export const metadata: Metadata = {
  title: "strangeLink - Talk to Random Strangers Online (Video & Text Chat)",
  description: "Meet random strangers worldwide instantly without login. Free anonymous video & text chat with live matchmaking and interest tags.",
  keywords: ["strangeLink", "random video chat", "stranger chat", "free chat", "anonymous chat", "talk to strangers"],
  authors: [{ name: "strangeLink" }],
  openGraph: {
    title: "strangeLink - Talk to Random Strangers Online",
    description: "Instant anonymous video and text chat with random strangers worldwide. No sign-up required.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <div className="bg-mesh-glow" />
        <div className="bg-grid-pattern" />
        <div style={{ position: "relative", zIndex: 1, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
          {children}
        </div>
      </body>
    </html>
  );
}

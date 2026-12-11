import type { Metadata, Viewport } from "next";
// Self-hosted fonts (SIL Open Font License), no CDN needed on the kiosk.
// Montserrat Alternates: geometric display face; Montserrat: body text. Both cover Mongolian Cyrillic (Ө, Ү).
import "@fontsource/montserrat-alternates/500.css";
import "@fontsource/montserrat-alternates/600.css";
import "@fontsource/montserrat-alternates/700.css";
import "@fontsource-variable/montserrat/wght.css";
import "@/styles/globals.css";
import "@/styles/redesign.css";
import "@/styles/showroom.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { AmbientBackground } from "@/components/layout/AmbientBackground";
import { GlassPointer } from "@/components/layout/GlassPointer";
import { IntroOverlay } from "@/components/layout/IntroOverlay";
import { ThemeSync, themeBootScript } from "@/components/layout/ThemeSync";
import { GestureProvider } from "@/features/gesture/GestureProvider";
import { KioskSession } from "@/features/kiosk-session/KioskSession";

export const metadata: Metadata = {
  title: { default: "ATELIER — A New Dimension of Shopping", template: "%s · ATELIER" },
  description: "Touchless, gesture-controlled 3D shopping.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#092214",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="night" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <AmbientBackground />
        <ThemeSync />
        <SiteHeader />
        <main>{children}</main>
        <GestureProvider />
        <KioskSession />
        <GlassPointer />
        <IntroOverlay />
      </body>
    </html>
  );
}

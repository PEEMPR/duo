import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { FONT_COOKIE, fontScalePct, parseFontScale } from "@/lib/font-scale";
import "./globals.css";

export const metadata: Metadata = {
  title: "Duo · พื้นที่ของเราสองคน",
  description: "ปฏิทิน รายการ เช็กอินประจำวัน และแผนของคู่รัก ในที่เดียว",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Duo", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#bfe0ea",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const font = parseFontScale((await cookies()).get(FONT_COOKIE)?.value);
  return (
    <html lang="th" data-font={font} style={font === "md" ? undefined : { fontSize: `${fontScalePct(font)}%` }}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Mali:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import StoreProvider from "./redux";
import { DebugRouter } from "./(components)/DebugRouter";
import AuthInitializer from "./(components)/AuthInitializer";
import { brand } from "@/lib/brand";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: brand.name,
  description: `${brand.tagline} template`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} antialiased`}
      >
        <StoreProvider>
          <AuthInitializer>
            <DebugRouter />
            {children}
          </AuthInitializer>
        </StoreProvider>
      </body>
    </html>
  );
}

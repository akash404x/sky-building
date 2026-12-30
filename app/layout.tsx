import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { NavigationProgressBar } from "@/components/ui/NavigationProgressBar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Sky Building — Smart Living. Smarter Management.",
    template: "%s | Sky Building",
  },
  description:
    "Private residential property and rental management platform for Sky Building.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#00BFFF",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased min-h-screen`}>
        <ThemeProvider>
          <LanguageProvider>
            <Suspense fallback={null}>
              <NavigationProgressBar />
            </Suspense>
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

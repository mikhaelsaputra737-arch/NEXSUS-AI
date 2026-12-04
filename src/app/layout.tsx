import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";
import { BRAND } from "@/lib/brand";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NEXSUS AI — Asisten AI Cerdas Buatan Mikhael Saputra",
  description: "Platform asisten kecerdasan buatan yang dikembangkan oleh Mikhael Saputra.",
  keywords: ["NEXSUS AI", "Personal AI", "AI Ecosystem", "Multi-Model", "Riset", "Pemrograman", "Analisis"],
  authors: [{ name: "Mikhael Saputra", url: "https://github.com/mikhaelsaputra737-arch" }],
  creator: "Mikhael Saputra",
  verification: {
    google: "iRcs-v2_heF8knmoxJ_ZuIWkQyuNz_MQ6L8_BimiJ3Y",
  },
  icons: {
    icon: "/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { THEME_SCRIPT } from "@/store/theme.store";
import AuthProvider from "@/components/authComponents/AuthProvider";

// The letters are stored in the project, so building never waits for a download.
const geistSans = localFont({
  variable: "--font-geist-sans",
  src: "./fonts/geist.woff2",
  weight: "100 900",
});

// Times Roman shapes, bundled so that phones without Times show the same letters.
const times = localFont({
  variable: "--font-times",
  adjustFontFallback: "Times New Roman",
  src: [
    { path: "./fonts/tinos-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/tinos-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/tinos-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/tinos-700-italic.woff2", weight: "700", style: "italic" },
  ],
});

const geistMono = localFont({
  variable: "--font-geist-mono",
  src: "./fonts/geist-mono.woff2",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Modano Couture AI",
  description: "AI-powered styling and wardrobe intelligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${times.variable} antialiased`}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

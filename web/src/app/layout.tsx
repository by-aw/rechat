import type { Metadata } from "next";
import { Google_Sans_Code, Google_Sans_Flex, Inter } from "next/font/google";
import "./globals.css";

// Only the axes we use, as all of them together make it 15 times bigger.
const sans = Google_Sans_Flex({
  variable: "--font-google-sans-flex",
  subsets: ["latin"],
  axes: ["ROND"],
  // Next doesn't know this font's measurements, so it can't make a matching fallback.
  adjustFontFallback: false,
});

const mono = Google_Sans_Code({
  variable: "--font-google-sans-code",
  subsets: ["latin"],
  adjustFontFallback: false,
});

// Figma's own font, for the cursors' name tags and chats.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Atelier Wrapped",
  description: "Your year in atelier",
  // Opens without Safari's bars from the home screen. Other phones go by manifest.ts.
  appleWebApp: { title: "Wrapped", statusBarStyle: "default" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

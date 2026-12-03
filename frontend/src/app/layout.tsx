import type { Metadata } from "next";
import dynamic from "next/dynamic";
import {
  Newsreader,
  Public_Sans,
  Source_Sans_3,
  Source_Serif_4,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  display: "swap",
});

// Only the default label face is preloaded; the others load when chosen.
const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// Dev only: in a production build the condition is folded and the import
// removed, so the switch ships in no bundle.
const DesignSwitch =
  process.env.NODE_ENV === "production"
    ? null
    : dynamic(() =>
        import("@/components/dev/design-switch").then((m) => m.DesignSwitch),
      );

export const metadata: Metadata = {
  title: "RSS Reader",
  description: "A personal RSS reader with LLM-powered relevance scoring.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${sourceSerif.variable} ${publicSans.variable} ${sourceSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>{children}</Providers>
          <Toaster />
          {DesignSwitch && <DesignSwitch />}
        </ThemeProvider>
      </body>
    </html>
  );
}

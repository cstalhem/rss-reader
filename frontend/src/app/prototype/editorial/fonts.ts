import {
  Libre_Caslon_Display,
  Libre_Caslon_Text,
  Libre_Franklin,
  Literata,
  Newsreader,
  Playfair_Display,
  Public_Sans,
  Source_Serif_4,
} from "next/font/google";

// Every candidate typeface of the mocks (#152 D5). Only the mock route's
// `layout.tsx` imports this file, so no other route loads them, and no test
// does either: the font loader runs only inside a Next build.
// `editorial.css` maps these variables to the three type roles, per pairing.

const caslonDisplay = Libre_Caslon_Display({
  variable: "--font-caslon-display",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const caslonText = Libre_Caslon_Text({
  variable: "--font-caslon-text",
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const literata = Literata({
  variable: "--font-literata",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

// Headlines only, so it needs no italic.
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const franklin = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
  display: "swap",
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  display: "swap",
});

/** The class names that define every candidate's CSS variable. */
export const FONT_VARIABLES = [
  caslonDisplay,
  caslonText,
  newsreader,
  sourceSerif,
  literata,
  playfair,
  franklin,
  publicSans,
]
  .map((font) => font.variable)
  .join(" ");

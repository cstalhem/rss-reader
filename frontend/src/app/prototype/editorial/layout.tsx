import {
  Libre_Caslon_Display,
  Libre_Caslon_Text,
  Libre_Franklin,
} from "next/font/google";

import "./editorial.css";

// The mock route loads its own typefaces here, so no other route loads them.
// `editorial.css` maps these variables to each direction's three type roles.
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

const franklin = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
  display: "swap",
});

export default function EditorialPrototypeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={`${caslonDisplay.variable} ${caslonText.variable} ${franklin.variable}`}
    >
      {children}
    </div>
  );
}

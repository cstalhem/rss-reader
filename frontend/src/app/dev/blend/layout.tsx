import { Libre_Caslon_Display } from "next/font/google";
import { notFound } from "next/navigation";

import "./blend.css";

const caslon = Libre_Caslon_Display({
  variable: "--font-caslon",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export default function BlendLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // A throwaway prototype for #179, as the specimen page: dev server only.
  if (process.env.NODE_ENV === "production") notFound();

  return <div className={caslon.variable}>{children}</div>;
}

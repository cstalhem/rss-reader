import "./editorial.css";
import { FONT_VARIABLES } from "./fonts";

// The mock route loads its own typefaces here, so no other route loads them.
export default function EditorialPrototypeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className={FONT_VARIABLES}>{children}</div>;
}

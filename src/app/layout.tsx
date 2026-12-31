import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rally — A little friendly competition",
  description: "Private invitations and friendly competition, shared with friends.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rally — A little friendly competition",
  description: "A local prototype for sending and accepting challenges with friends.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

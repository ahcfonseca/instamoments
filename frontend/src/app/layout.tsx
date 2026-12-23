import type { Metadata } from "next";
import { fraunces, inter } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Instamoments",
    template: "%s | Instamoments",
  },
  description: "Share your moments and discover stories through photography.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}

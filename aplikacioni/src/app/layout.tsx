import type { Metadata } from "next";
import "./globals.css";
import Pwa from "@/components/Pwa";
import Njoftimet from "@/components/Njoftimet";

export const metadata: Metadata = {
  title: "RideShare",
  description: "Udhëtimet për AAB",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sq">
      <body><Pwa /><Njoftimet />{children}</body>
    </html>
  );
}

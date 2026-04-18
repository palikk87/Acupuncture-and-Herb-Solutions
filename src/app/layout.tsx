import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navigation } from "@/components/navigation";
import { getSessionContext } from "@/lib/auth";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Acupuncture and Herb Solutions",
  description:
    "Traditional Chinese Medicine wellness platform with AI consultation, practitioner scheduling, and secure operations.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSessionContext();
  const role = session?.role ?? null;

  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Navigation role={role} />
        <main className="app-main">{children}</main>
      </body>
    </html>
  );
}

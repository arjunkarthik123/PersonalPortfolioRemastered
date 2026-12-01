import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import "./globals.css";

const overpass = Overpass({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-overpass" });

export const metadata: Metadata = {
  // Origin only: Next.js adds the GitHub Pages base path to image URLs itself.
  metadataBase: new URL("https://arjunkarthik123.github.io"),
  title: "Arjun Karthik | Software Engineering & Management Portfolio",
  description:
    "Personal portfolio of Arjun Karthik — Final-year Software Engineering & Management (B.Eng.Mgt) student at McMaster University. Experience at Citi, Veoneer, Transpire Technologies, Academic Teaching, and MEMS Leadership.",
  keywords: [
    "Arjun Karthik",
    "Software Engineering",
    "McMaster University",
    "Management",
    "Citi",
    "Veoneer",
    "Transpire Technologies",
    "Machine Learning",
    "PyTorch",
    "Spring Boot",
    "React",
    "Distributed Systems",
  ],
  authors: [{ name: "Arjun Karthik" }],
  openGraph: {
    type: "website",
    siteName: "Arjun Karthik",
    title: "Arjun Karthik | Software Engineering & Management",
    description:
      "Final-year Software Engineering & Management student at McMaster University. Previously at Citi and Veoneer.",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050b18",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={overpass.variable}>
      <body>{children}</body>
    </html>
  );
}
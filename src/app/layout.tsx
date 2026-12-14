import type { Metadata } from "next";
import { Fraunces, Manrope, Playfair_Display, Sora } from "next/font/google";
import { AccessibilityBar } from "@/components/AccessibilityBar";
import { AccessibilityProvider } from "@/lib/accessibility/AccessibilityContext";
import "./globals.css";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

// Tipografías del diseño nuevo de la plataforma (Manrope para el texto, Playfair para los títulos).
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "PRISMA",
  description: "PRISMA: formaciones, libros y actividades de Corporación Penser, en una versión sencilla para personas mayores.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${sora.variable} ${fraunces.variable} ${manrope.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <AccessibilityProvider>
          <AccessibilityBar />
          {children}
        </AccessibilityProvider>
      </body>
    </html>
  );
}

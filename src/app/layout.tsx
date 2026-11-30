import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import { ToastProvider } from "@/components/Toast";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { IdleTimeout } from "@/components/IdleTimeout";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://parcelasscc.vercel.app"),
  title: "Parcela SSCC — Sistema de Reservas",
  description: "Sistema de reservas exclusivo para las familias socias del Colegio Sagrados Corazones. Reserva tu día en la parcela, agrega espacios y recibe tu código QR de acceso.",
  keywords: ["parcela SSCC", "reservas", "colegio sagrados corazones", "quincho", "familia"],
  icons: {
    icon: "/logo-sscc.png",
    apple: "/logo-sscc.png",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "Parcela SSCC — Sistema de Reservas",
    description: "Sistema de reservas exclusivo para las familias socias del Colegio Sagrados Corazones.",
    url: "https://parcelasscc.vercel.app",
    siteName: "Parcela SSCC",
    images: [{ url: "/logo-sscc-full.png", width: 1280, height: 334, alt: "Parcela SSCC" }],
    locale: "es_CL",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Parcela SSCC — Sistema de Reservas",
    description: "Sistema de reservas exclusivo para las familias socias del Colegio Sagrados Corazones.",
    images: ["/logo-sscc-full.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SessionProvider>
          <ToastProvider>{children}</ToastProvider>
          <IdleTimeout />
        </SessionProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}

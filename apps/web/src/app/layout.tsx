import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tollbox - Metered USDC Fee Paymaster for Stellar",
  description:
    "Pay Stellar Protocol 30 fees in Circle USDC from a zero-XLM smart account (Ed25519 or ML-DSA-65). Quotes Reflector CEX live, meters CAP-84 W... tenant budgets, and blocks OZ#1080 replays.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

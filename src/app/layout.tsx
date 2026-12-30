import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import "./swipeloan.css";
import { Providers } from "@/components/Providers";
import { Analytics } from "@/components/Analytics";
import { brandConfig } from "@/config/brand.config";
import { SEOTags } from "@/components/SEOTags";

// The two typefaces used on swipeloan.in
const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
    title: `${brandConfig.name} - ${brandConfig.tagline}`,
    description: brandConfig.tagline,
    ...(brandConfig.favicon && {
        icons: {
            icon: brandConfig.favicon,
            shortcut: brandConfig.favicon,
            apple: brandConfig.favicon,
        },
    }),
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        // Font variables sit on <html> so the :root --sm-font-* tokens can resolve them
        <html lang="en" className={`${figtree.variable} ${bricolage.variable}`}>
            <body className="font-sans">
                <SEOTags />
                <Analytics />
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}

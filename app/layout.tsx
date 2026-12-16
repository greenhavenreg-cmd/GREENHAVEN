import type React from "react"
import type { Metadata, Viewport } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { AppWrapper } from "@/components/app-wrapper"
import { buildPiSdkEarlyLoaderScript } from "@/lib/pi-sdk-early-loader"
import { PUBLIC_PREFIX_ROUTES } from "@/lib/routing/public-route-policy"
import { PI_NETWORK_CONFIG } from "@/lib/system-config"
import "./globals.css"
import "./gh-design-system.css"
import "./gh-premium-overhaul.css"
import "./gh-executive-premium.css"
import "./gh-experience-polish.css"
import "./gh-wallet-premium.css"
import "./gh-success-moment.css"
import "./gh-product-experience-v2.css"
import "./gh-premium-system-v3.css"
import "./gh-experience-elite-run677.css"
import "./gh-experience-atlas-run681.css"
import "./gh-mainnet-experience-run684.css"
import "./gh-world-class-run685.css"
import "./gh-signature-stripes-run720.css"
import "./gh-product-wide-first-wave-run721.css"
import "./gh-unified-liquid-experience-run722.css"
import "./gh-screen-refinement-run723.css"
import "./gh-immersive-experience-run725.css"

const PI_SDK_EARLY_LOADER = buildPiSdkEarlyLoaderScript(PI_NETWORK_CONFIG.SDK_URL, PUBLIC_PREFIX_ROUTES)

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "")

export const metadata: Metadata = {
  ...(appUrl ? { metadataBase: new URL(appUrl.startsWith("http") ? appUrl : `https://${appUrl}`) } : {}),
  title: {
    default: "GreenHaven",
    template: "%s · GreenHaven",
  },
  description:
    "GreenHaven is a Pi Browser social app: profiles, communities, messaging, and marketplace utility with π payments. Internal GHC rewards are optional and separate from π.",
  applicationName: "GreenHaven",
  authors: [{ name: "GreenHaven" }],
  generator: "GreenHaven",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "GreenHaven",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "GreenHaven",
    title: "GreenHaven",
    description:
      "Social, communities, messaging and marketplace for Pioneers — π payments in-app, built for Pi Browser.",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "gh-experience-release": "RUN685",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#059669" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background" suppressHydrationWarning>
      <head>
        {/* RUN375: load the official Pi SDK before hydration on authenticated routes only (public routes load none). */}
        <script dangerouslySetInnerHTML={{ __html: PI_SDK_EARLY_LOADER }} />
        <style>{`
html {
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
      </head>
      <body className="bg-background antialiased">
        <AppWrapper>{children}</AppWrapper>
      </body>
    </html>
  )
}

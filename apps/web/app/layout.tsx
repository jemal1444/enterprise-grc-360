import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"Enterprise GRC 360",description:"Governance, Risk, Compliance and Internal Audit"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning>{children}</body></html>}

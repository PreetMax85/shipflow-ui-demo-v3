import "./globals.css";
import type { Metadata } from "next";
import Sidebar from "@/components/Sidebar";
import CommandPalette from "@/components/CommandPalette";
import { StoreProvider } from "@/components/Store";

export const metadata: Metadata = { title: "ShipFlow AI", description: "AI-assisted product delivery platform (prototype UI)" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <CommandPalette />
          <div className="flex min-h-screen flex-col md:flex-row">
            <Sidebar />
            <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}

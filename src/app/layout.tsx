import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { ChatAssistant } from "@/components/chat-assistant";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aaryacloud | Enterprise IT Ecosystem",
  description:
    "AI-powered IT solutions, vetted on-demand talent, automated NDAs and milestone-protected escrow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>
          {children}
          <ChatAssistant />
        </Providers>
      </body>
    </html>
  );
}

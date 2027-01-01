import { DM_Serif_Display, Plus_Jakarta_Sans } from "next/font/google";

// Fonts for the landing page. globals.css maps them to font-headline and font-landing.
const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-dm-serif",
});
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${dmSerif.variable} ${jakarta.variable} flex flex-1 flex-col bg-paper font-landing`}>
      {children}
    </div>
  );
}

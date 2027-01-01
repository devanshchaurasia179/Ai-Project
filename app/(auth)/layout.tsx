import { Dancing_Script, Instrument_Serif, Jost, Oswald, Poppins } from "next/font/google";
import { ToastProvider } from "@/components/toast";

// Fonts for the auth screens (/login, /onboarding). Each exposes a CSS variable that
// globals.css maps to font-display, font-heading, font-subheading, font-body and font-script.
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-poppins" });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });
const dancingScript = Dancing_Script({ subsets: ["latin"], variable: "--font-dancing-script" });

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${instrumentSerif.variable} ${oswald.variable} ${poppins.variable} ${jost.variable} ${dancingScript.variable} flex flex-1 flex-col font-body`}
    >
      <ToastProvider>{children}</ToastProvider>
    </div>
  );
}

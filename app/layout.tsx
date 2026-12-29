import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "শরীফ টেস্ট পেপার এসএসসি",
  description: "নিরাপদ অনলাইন ফাইল সংগ্রহশালা"
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="bn"><body>{children}</body></html>;
}

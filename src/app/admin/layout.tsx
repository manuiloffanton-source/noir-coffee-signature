import type { Metadata } from "next";
import "./admin-theme.css";

export const metadata: Metadata = {
  title: {
    default: "NOIR Management",
    template: "%s | NOIR Management",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="noir-admin-scope min-h-screen bg-[#F6F1E9] text-[#161210]">
      {children}
    </div>
  );
}

import type { Metadata } from "next";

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
    <div className="min-h-screen bg-[#F5F2EC] text-[#141414]">
      {children}
    </div>
  );
}

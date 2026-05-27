import { BannerConsentimento } from "@/components/lgpd/BannerConsentimento";

export default function LayoutDashboard({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {children}
      <BannerConsentimento />
    </div>
  );
}

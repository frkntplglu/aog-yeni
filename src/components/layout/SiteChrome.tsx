"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function SiteChrome({ children, header, footer }: { children: ReactNode; header: ReactNode; footer: ReactNode }) {
  const pathname = usePathname();
  const panel = pathname === "/admin" || pathname.startsWith("/admin/");
  return <>{!panel && header}<main id="main">{children}</main>{!panel && footer}</>;
}

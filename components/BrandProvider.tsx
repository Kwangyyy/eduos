"use client";

import { useSession } from "next-auth/react";
import { useEffect } from "react";
import type { Tenant } from "@/lib/types";

// Applies the signed-in tenant's brand palette to the CSS variables that
// Tailwind's `brand` colors read from — so the whole UI re-themes per school.
// Reverts to the globals.css defaults (blue) when signed out.
const SHADES: (keyof Tenant["brand"])[] = ["50", "100", "300", "600", "700", "800"];
const DEFAULTS: Tenant["brand"] = {
  "50": "238 246 255", "100": "217 234 255", "300": "142 193 255",
  "600": "30 94 235", "700": "24 73 208", "800": "26 62 168",
};

export function BrandProvider() {
  const { data: session } = useSession();
  const brand = (session?.user as { tenant?: Tenant } | undefined)?.tenant?.brand;

  useEffect(() => {
    const root = document.documentElement;
    const palette = brand ?? DEFAULTS;
    for (const shade of SHADES) root.style.setProperty(`--brand-${shade}`, palette[shade]);
  }, [brand]);

  return null;
}

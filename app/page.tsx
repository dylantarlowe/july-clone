"use client";

import { useEffect } from "react";
import { useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";

import BrandHome from "./brand-home";
import AgencyNavbar from "./components/agency-navbar";
import BrandNavbar from "./components/brand-navbar";
import Dashboard from "./dashboard";
import { usePortal, type PortalType } from "./context/portal-context";

function resolvePortal(searchParams: ReadonlyURLSearchParams): PortalType {
  const portal = searchParams.get("portal");
  if (!portal) return "brand";
  return portal.toLowerCase() === "brand" ? "brand" : "agency";
}

export default function Home() {
  const searchParams = useSearchParams();
  const resolvedPortal = resolvePortal(searchParams);
  const { portal, setPortal } = usePortal();

  useEffect(() => {
    if (portal !== resolvedPortal) {
      setPortal(resolvedPortal);
    }
  }, [portal, resolvedPortal, setPortal]);

  return (
    <div
      className="flex min-h-screen bg-[#fbfdfc] text-slate-900"
      style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}
    >
      {portal === "brand" ? <BrandNavbar activeId="overview" /> : <AgencyNavbar activeId="home" />}
      {portal === "brand" ? <BrandHome /> : <Dashboard />}
    </div>
  );
}

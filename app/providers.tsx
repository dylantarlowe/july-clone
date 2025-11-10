"use client";

import { ReactNode } from "react";

import { AgencyProvider } from "./context/agency-context";
import { BrandProvider } from "./context/brand-context";
import { PortalProvider, type PortalType } from "./context/portal-context";

const DEFAULT_PORTAL: PortalType = "brand";

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <PortalProvider initialPortal={DEFAULT_PORTAL}>
            <AgencyProvider>
                <BrandProvider>{children}</BrandProvider>
            </AgencyProvider>
        </PortalProvider>
    );
}


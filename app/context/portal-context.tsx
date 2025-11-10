"use client";

import { createContext, useContext, useMemo, useState } from "react";

export type PortalType = "agency" | "brand";

type PortalContextValue = {
    portal: PortalType;
    setPortal: (value: PortalType) => void;
};

const PortalContext = createContext<PortalContextValue | undefined>(undefined);

type PortalProviderProps = {
    initialPortal?: PortalType;
    children: React.ReactNode;
};

export function PortalProvider({ initialPortal = "agency", children }: PortalProviderProps) {
    const [portal, setPortal] = useState<PortalType>(initialPortal);
    const value = useMemo<PortalContextValue>(() => ({ portal, setPortal }), [portal]);

    return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal() {
    const context = useContext(PortalContext);
    if (!context) {
        throw new Error("usePortal must be used within a PortalProvider");
    }
    return context;
}


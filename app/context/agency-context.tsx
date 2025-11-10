"use client";

import { ReactNode, createContext, useContext, useMemo } from "react";

type AgencyContextValue = {
    agencyId: string;
    agencyName: string;
};

const AgencyContext = createContext<AgencyContextValue | undefined>(undefined);

export const AGENCY_ID = "269d9d36-0d58-4f3f-a94d-44a77c57d5d0";
export const AGENCY_NAME = "Signal North Talent";

export function AgencyProvider({ children }: { children: ReactNode }) {
    const value = useMemo<AgencyContextValue>(
        () => ({
            agencyId: AGENCY_ID,
            agencyName: AGENCY_NAME,
        }),
        []
    );

    return <AgencyContext.Provider value={value}>{children}</AgencyContext.Provider>;
}

export function useAgency() {
    const context = useContext(AgencyContext);

    if (!context) {
        throw new Error("useAgency must be used within an AgencyProvider");
    }

    return context;
}


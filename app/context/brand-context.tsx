"use client";

import { ReactNode, createContext, useContext, useMemo } from "react";

type BrandContextValue = {
    brandId: string | null;
    brandName: string;
};

const DEFAULT_BRAND_ID = "52e737c5-c2f9-41ff-a6c1-96ebbc526f35";
const DEFAULT_BRAND_NAME = "Aurora Living";

const BrandContext = createContext<BrandContextValue | undefined>(undefined);

export function BrandProvider({ children }: { children: ReactNode }) {
    const value = useMemo<BrandContextValue>(
        () => ({
            brandId: DEFAULT_BRAND_ID,
            brandName: DEFAULT_BRAND_NAME,
        }),
        []
    );

    return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export function useBrand() {
    const context = useContext(BrandContext);

    if (!context) {
        throw new Error("useBrand must be used within a BrandProvider");
    }

    return context;
}



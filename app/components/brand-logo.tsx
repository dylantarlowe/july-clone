import clsx from "clsx";
import { useMemo, useState } from "react";

type BrandLogoProps = {
    brand: string;
    logo_url?: string;
    size?: "small" | "medium" | "large";
};

function useBrandGradient(brand: string) {
    const hue = useMemo(() => {
        const code = brand
            .split("")
            .reduce((acc, char) => acc + char.charCodeAt(0), 0);

        return code % 360;
    }, [brand]);

    return `linear-gradient(135deg, hsl(${hue} 70% 88%), hsl(${hue} 70% 68%))`;
}


export function BrandLogo({ brand, logo_url, size }: BrandLogoProps) {
    const [failed, setFailed] = useState(false);
    const gradient = useBrandGradient(brand);
    const initials = useMemo(
        () =>
            brand
                .split(" ")
                .map((part) => part[0] ?? "")
                .join("")
                .slice(0, 2)
                .toUpperCase(),
        [brand]
    );

    return (
        <div
            className={clsx(
                "flex items-center justify-center overflow-hidden rounded-full border border-slate-200/60 bg-white shadow-sm shadow-slate-900/5",
                size === "small" ? "h-6 w-6" : size === "medium" ? "h-12 w-12" : "h-18 w-18"
            )}
            style={{ background: gradient }}
        >
            {!failed && logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={logo_url}
                    alt={`${brand} logo`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    onError={() => setFailed(true)}
                />
            ) : (
                <span className={clsx("font-semibold text-slate-800", size === "small" ? "text-xs" : size === "medium" ? "text-sm" : "text-2xl")}>{initials}</span>
            )}
        </div>
    );
}

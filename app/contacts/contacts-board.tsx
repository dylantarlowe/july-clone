"use client";

import { type CSSProperties, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CONTACTS } from "../mock_data/contacts";
import { ContactType } from "../types/database-types";
import { BrandLogo } from "../components/brand-logo";

const LABEL_MAP: Record<ContactType, string> = {
    brand: "Brands",
    agency: "Agencies",
};

export default function ContactsBoard() {
    const [activeType, setActiveType] = useState<ContactType>("brand");
    const [searchTerm, setSearchTerm] = useState("");

    const filteredContacts = useMemo(() => {
        const normalized = searchTerm.trim().toLowerCase();
        return CONTACTS.filter((contact) => {
            if (contact.type !== activeType) {
                return false;
            }
            if (!normalized) {
                return true;
            }
            const haystack = `${contact.brand} ${contact.email} ${contact.category}`.toLowerCase();
            return haystack.includes(normalized);
        });
    }, [activeType, searchTerm]);

    const toggleOptions: ContactType[] = ["brand", "agency"];
    const countsByType = useMemo(() => {
        return toggleOptions.reduce<Record<ContactType, number>>((acc, type) => {
            acc[type] = CONTACTS.filter((contact) => contact.type === type).length;
            return acc;
        }, { brand: 0, agency: 0 });
    }, []);
    const activeIndex = toggleOptions.indexOf(activeType);
    const [sliderRect, setSliderRect] = useState({ width: 0, left: 0 });
    const containerRef = useRef<HTMLDivElement | null>(null);
    const optionRefs = useRef<Record<ContactType, HTMLButtonElement | null>>({ brand: null, agency: null });

    // used for the slider toggle (nothing important to data loading)
    useLayoutEffect(() => {
        const container = containerRef.current;
        const target = optionRefs.current[activeType];
        if (!container || !target) {
            return;
        }
        const { left: containerLeft } = container.getBoundingClientRect();
        const { width, left } = target.getBoundingClientRect();
        setSliderRect({ width, left: left - containerLeft });
    }, [activeType]);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }
        const observer = new ResizeObserver(() => {
            const target = optionRefs.current[activeType];
            if (!target) {
                return;
            }
            const { left: containerLeft } = container.getBoundingClientRect();
            const { width, left } = target.getBoundingClientRect();
            setSliderRect({ width, left: left - containerLeft });
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [activeType]);

    const sliderStyles: CSSProperties = {
        width: sliderRect.width,
        transform: `translateX(${sliderRect.left - 8}px)`,
    };
    const activeLabel = LABEL_MAP[activeType];

    return (
        <main className="flex flex-1 flex-col">
            <div className="flex flex-row gap-2 justify-start items-baseline px-7 py-2">
                <p className="text-lg text-slate-700">Contacts</p>
                <p className="text-sm text-slate-500">{CONTACTS.length}</p>
            </div>
            <div className="h-px w-full bg-slate-200/70"></div>
            <div className="px-6 pt-4 flex flex-1 flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div
                            ref={containerRef}
                            className="relative inline-flex w-full max-w-xs items-center gap-2 rounded-lg bg-slate-100 p-2 text-xs shadow-inner shadow-slate-900/5"
                        >
                            <span
                                className="pointer-events-none absolute top-1 bottom-1 rounded-md bg-white shadow transition-transform duration-300 ease-out"
                                style={sliderStyles}
                            />
                            {toggleOptions.map((type) => {
                                const isActive = type === activeType;
                                return (
                                    <button
                                        key={type}
                                        ref={(node) => {
                                            optionRefs.current[type] = node;
                                        }}
                                        type="button"
                                        onClick={() => setActiveType(type)}
                                        className={`relative z-10 flex-1 rounded-md px-4 py-1 cursor-pointer text-sm transition-colors duration-200 ${isActive
                                            ? "text-slate-900"
                                            : "text-slate-500 hover:text-slate-700"
                                            }`}
                                        aria-pressed={isActive}
                                    >
                                        <span>{LABEL_MAP[type]}</span>
                                        <span className="pl-1 text-xs text-slate-400">{countsByType[type]}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <div className="w-full max-w-xs">
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search brand, email, category"
                            className="w-full rounded-md border border-slate-200/70 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm shadow-slate-900/5 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
                        />
                    </div>
                </div>

                <section className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm shadow-slate-900/5">
                    {filteredContacts.length === 0 ? (
                        <div className="flex flex-1 items-center justify-center px-8 py-16 text-sm text-slate-400">
                            Nothing yet. Add your first {activeLabel.toLowerCase()} contact.
                        </div>
                    ) : (
                        <div className="flex flex-col">
                            {filteredContacts.map((contact, index) => (
                                <div
                                    key={contact.id}
                                    className={`flex flex-col gap-3 border-t border-slate-200/70 px-6 py-3 transition hover:bg-slate-50/70 lg:flex-row lg:items-center lg:justify-between ${index === 0 ? "border-t-0" : ""
                                        }`}
                                >
                                    <div className="flex flex-1 items-center gap-3">
                                        <BrandLogo brand={contact.brand} logo_url={contact.logo_url} size="medium" />
                                        <div className="flex flex-col">
                                            <span className="tracking-wide text-sm text-slate-700">{contact.brand}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-1 flex-col gap-1 text-sm text-slate-500 lg:flex-row lg:items-center lg:justify-end lg:gap-6">
                                        <a
                                            href={`mailto:${contact.email}`}
                                            className="text-slate-500 underline decoration-slate-300 underline-offset-2 transition hover:text-slate-900 hover:decoration-slate-500"
                                        >
                                            {contact.email}
                                        </a>
                                    </div>
                                    <div className="flex flex-1 justify-end text-sm text-slate-500">
                                        <span className="text-slate-400">{contact.category}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}



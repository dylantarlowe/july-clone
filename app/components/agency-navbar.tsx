"use client";

import Navbar, { type IconKey } from "./navbar";

type AgencyNavbarProps = {
    activeId?: IconKey;
};

export default function AgencyNavbar({ activeId = "home" }: AgencyNavbarProps) {
    return <Navbar initialActiveId={activeId} />;
}



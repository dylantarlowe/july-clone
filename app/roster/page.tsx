import Navbar from "../components/navbar";
import RosterBoard from "./roster-board";

export default function RosterPage() {
    return (
        <div
            className="flex min-h-screen bg-[#fbfdfc] text-slate-900"
            style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}
        >
            <Navbar initialActiveId="roster" />
            <RosterBoard />
        </div>
    );
}



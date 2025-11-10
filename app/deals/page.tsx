import DealsBoard from "./deals-board";
import Navbar from "../components/navbar";

export default function DealsPage() {
    return (
        <div
            className="flex min-h-screen bg-[#fbfdfc] text-slate-900"
            style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}
        >
            <Navbar initialActiveId="deals" />
            <DealsBoard />
        </div>
    );
}



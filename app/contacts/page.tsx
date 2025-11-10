import ContactsBoard from "./contacts-board";
import Navbar from "../components/navbar";

export default function ContactsPage() {
    return (
        <div
            className="flex min-h-screen bg-[#fbfdfc] text-slate-900"
            style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}
        >
            <Navbar initialActiveId="contacts" />
            <ContactsBoard />
        </div>
    );
}



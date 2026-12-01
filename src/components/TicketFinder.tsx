"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
    Search,
    Ticket,
    Calendar,
    Clock,
    MapPin,
    CheckCircle2,
    Share2,
    Printer,
    Download,
    ArrowLeft,
    Phone,
    User,
    Building2,
    ShieldCheck,
    Loader2,
    AlertCircle,
    RotateCcw,
    Sparkles,
} from "lucide-react";
import { formatMobile } from "@/lib/councillor-utils";

interface DelegateTicket {
    id: string;
    ticketNumber: string;
    name: string;
    mobile: string;
    sector: string;
    unit: string;
    designation?: string | null;
    isAdmitted: boolean;
    admittedAt?: string | null;
    qrCode: string;
    event: {
        title: string;
        date: string;
        time: string;
        venue: string;
        image?: string;
    };
}

export function TicketFinder() {
    const searchParams = useSearchParams();
    const [mobile, setMobile] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [delegates, setDelegates] = useState<DelegateTicket[]>([]);
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [hasSearched, setHasSearched] = useState(false);
    const ticketRef = useRef<HTMLDivElement | null>(null);

    // If query string has ?mobile= or ?ticket=, auto search
    useEffect(() => {
        const queryMobile = searchParams.get("mobile");
        const queryTicket = searchParams.get("ticket") || searchParams.get("code");
        if (queryMobile) {
            setMobile(queryMobile);
            performLookup({ mobile: queryMobile });
        } else if (queryTicket) {
            performLookup({ ticket: queryTicket });
        }
    }, [searchParams]);

    const performLookup = async (params: { mobile?: string; ticket?: string }) => {
        setLoading(true);
        setError(null);
        setHasSearched(true);
        try {
            const query = new URLSearchParams();
            if (params.mobile) query.set("mobile", params.mobile);
            if (params.ticket) query.set("ticket", params.ticket);

            const res = await fetch(`/api/tickets/lookup?${query.toString()}`);
            const data = await res.json();

            if (res.ok && data.found && data.delegates?.length > 0) {
                setDelegates(data.delegates);
                setSelectedIdx(0);
            } else {
                setDelegates([]);
                setError(
                    data.message ||
                        "No delegate ticket found for this mobile number. Please check if you entered the registered 10-digit number."
                );
            }
        } catch (err: any) {
            setError(err.message || "Failed to search ticket. Please try again.");
            setDelegates([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const cleaned = mobile.trim();
        if (!cleaned) {
            setError("Please enter your 10-digit mobile number");
            return;
        }
        performLookup({ mobile: cleaned });
    };

    const currentTicket = delegates[selectedIdx] || null;

    // Handle Print
    const handlePrint = () => {
        window.print();
    };

    // Handle WhatsApp Share
    const handleWhatsAppShare = () => {
        if (!currentTicket) return;
        const text = `*SSF Pulikkal Division Students' Council 2026 - Delegate Pass*\n\n` +
            `*Name:* ${currentTicket.name}\n` +
            `*Sector:* ${currentTicket.sector}\n` +
            `*Unit:* ${currentTicket.unit}\n` +
            `*Ticket No:* ${currentTicket.ticketNumber}\n` +
            `*Date:* ${currentTicket.event.date}\n` +
            `*Venue:* ${currentTicket.event.venue}\n\n` +
            `View Pass: ${window.location.origin}/tickets?ticket=${currentTicket.ticketNumber}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
    };

    return (
        <div className="w-full max-w-4xl mx-auto px-4 py-8 sm:py-12">
            {/* Header Section */}
            <div className="text-center space-y-3 mb-8 sm:mb-12 print:hidden">
                <div className="inline-flex items-center gap-2 bg-black/5 text-black px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider uppercase">
                    <Sparkles size={13} className="text-amber-500" /> Official Ticket Portal
                </div>
                <h1 className="text-3xl sm:text-5xl font-display font-medium text-black tracking-tight">
                    Find Your Council Ticket
                </h1>
                <p className="text-sm sm:text-base text-gray-500 max-w-lg mx-auto leading-relaxed">
                    Enter your registered 10-digit mobile number to view and download your official Students' Council 2026 Delegate Pass.
                </p>
            </div>

            {/* Mobile Number Search Form */}
            <div className="max-w-md mx-auto mb-10 print:hidden">
                <form
                    onSubmit={handleSearch}
                    className="bg-white border border-gray-200/80 rounded-2xl p-2.5 sm:p-3 shadow-md hover:shadow-lg transition-shadow"
                >
                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-mono text-sm font-semibold">
                                +91
                            </span>
                            <input
                                type="tel"
                                inputMode="numeric"
                                placeholder="Enter 10-digit mobile number"
                                value={mobile}
                                onChange={(e) => setMobile(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-transparent text-black text-sm font-mono placeholder:text-gray-400 focus:outline-none"
                                autoFocus
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading || !mobile.trim()}
                            className="bg-black text-white hover:bg-gray-800 disabled:opacity-50 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 shrink-0 shadow-sm"
                        >
                            {loading ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Search size={16} />
                            )}
                            Find Ticket
                        </button>
                    </div>
                </form>

                {error && (
                    <div className="mt-4 p-4 bg-red-50/80 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2.5 animate-in fade-in">
                        <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-500" />
                        <div>
                            <p className="font-semibold text-sm">Ticket Not Found</p>
                            <p className="mt-0.5 leading-relaxed text-red-600">{error}</p>
                            <p className="mt-2 text-[11px] text-gray-500">
                                If you need assistance, please contact the council registration helpline.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Multiple Tickets Selector (if 1 mobile has multiple councillors) */}
            {delegates.length > 1 && (
                <div className="mb-6 max-w-md mx-auto print:hidden">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2 text-center">
                        Multiple Passes Found ({delegates.length})
                    </p>
                    <div className="flex gap-2 justify-center">
                        {delegates.map((d, i) => (
                            <button
                                key={d.id}
                                onClick={() => setSelectedIdx(i)}
                                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                                    selectedIdx === i
                                        ? "bg-black text-white border-black shadow-sm"
                                        : "bg-white text-gray-600 border-gray-200 hover:border-black"
                                }`}
                            >
                                {d.name} ({d.ticketNumber})
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* THE TICKET PASS CARD */}
            {currentTicket && (
                <div className="space-y-6">
                    {/* Visual Card */}
                    <div
                        ref={ticketRef}
                        className="max-w-3xl mx-auto bg-white rounded-3xl overflow-hidden shadow-2xl border border-gray-200 transition-all text-black relative flex flex-col sm:flex-row"
                    >
                        {/* Left Section: QR Code + Name, Sector, Mobile No */}
                        <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between bg-white relative">
                            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 my-auto">
                                {/* Dark Rounded QR Code Box */}
                                <div className="shrink-0 flex flex-col items-center">
                                    <div className="bg-[#1c1c1c] p-3.5 rounded-2xl shadow-md">
                                        <img
                                            src={currentTicket.qrCode}
                                            alt={`QR Code for ${currentTicket.ticketNumber}`}
                                            className="w-36 h-36 sm:w-40 sm:h-40 object-contain rounded-lg bg-white p-1.5"
                                        />
                                    </div>
                                    <span className="mt-2 text-[11px] font-mono font-bold text-gray-500 tracking-wider">
                                        {currentTicket.ticketNumber}
                                    </span>
                                </div>

                                {/* Name, Sector, Mobile No */}
                                <div className="text-center sm:text-left space-y-1.5 pb-1">
                                    <div>
                                        <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 block">
                                            Name
                                        </span>
                                        <h3 className="text-lg sm:text-xl font-black text-gray-950 tracking-tight leading-tight">
                                            {currentTicket.name}
                                        </h3>
                                    </div>
                                    <div>
                                        <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 block">
                                            Sector
                                        </span>
                                        <p className="text-sm font-bold text-gray-800">
                                            {currentTicket.sector}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 block">
                                            Mobile No
                                        </span>
                                        <p className="text-sm font-mono font-semibold text-gray-700">
                                            {formatMobile(currentTicket.mobile)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Admission Status Badge */}
                            <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                                {currentTicket.isAdmitted ? (
                                    <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-[11px] font-bold px-3 py-1 rounded-full">
                                        <CheckCircle2 size={13} className="text-emerald-600" />
                                        <span>ADMITTED</span>
                                    </div>
                                ) : (
                                    <div className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-700 text-[11px] font-bold px-3 py-1 rounded-full">
                                        <ShieldCheck size={13} className="text-gray-500" />
                                        <span>CONFIRMED PASS</span>
                                    </div>
                                )}
                                <span className="text-[10px] text-gray-400 font-medium">
                                    {currentTicket.unit}
                                </span>
                            </div>
                        </div>

                        {/* Perforated Divider */}
                        <div className="border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-gray-200 relative" />

                        {/* Right Stub: Division Students' Council Branding */}
                        <div className="sm:w-64 bg-[#f4f4f4] p-6 flex flex-col justify-between text-left shrink-0">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-gray-500 flex items-center justify-between">
                                <span>SAMASTHA CENTENARY</span>
                                <span>SSF</span>
                            </div>

                            <div className="my-5 space-y-1">
                                <p className="text-lg font-light text-gray-900 leading-none">
                                    Division
                                </p>
                                <p className="text-xl font-black text-gray-950 leading-none">
                                    Students&apos;
                                </p>
                                <div className="bg-gradient-to-b from-red-600 to-orange-500 text-white font-black text-3xl tracking-tight px-2 py-1 rounded-md inline-block leading-none">
                                    COUNCIL
                                </div>
                                <div className="pt-2 space-y-1">
                                    <div className="bg-orange-500 text-white text-[11px] font-black tracking-wide px-2 py-0.5 rounded-xs inline-block">
                                        2026 DECEMBER 18
                                    </div>
                                    <br />
                                    <div className="bg-red-600 text-white text-xs font-black tracking-wider px-2 py-0.5 rounded-xs inline-block">
                                        PULIKKAL
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-gray-200/80">
                                <p className="text-[11px] font-bold text-gray-900 leading-tight">
                                    SSF Pulikkal Division
                                </p>
                                <p className="text-[10px] text-gray-500 leading-tight">
                                    Students&apos; Centre, Siyamkandam
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="max-w-md mx-auto flex flex-wrap gap-2.5 justify-center print:hidden">
                        <button
                            onClick={handlePrint}
                            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-black text-white py-3 px-4 rounded-xl text-xs font-semibold hover:bg-gray-800 transition-colors shadow-sm"
                        >
                            <Printer size={15} /> Print / Save PDF
                        </button>

                        <button
                            onClick={handleWhatsAppShare}
                            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-emerald-600 text-white py-3 px-4 rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
                        >
                            <Share2 size={15} /> WhatsApp Share
                        </button>

                        <button
                            onClick={() => {
                                setDelegates([]);
                                setMobile("");
                                setHasSearched(false);
                            }}
                            className="w-full inline-flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 py-2.5 px-4 rounded-xl text-xs font-semibold hover:bg-gray-50 transition-colors"
                        >
                            <RotateCcw size={14} /> Search Another Mobile Number
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

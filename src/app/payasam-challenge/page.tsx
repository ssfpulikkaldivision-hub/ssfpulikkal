import { Suspense } from "react";
import { PayasamPublicForm } from "@/components/PayasamPublicForm";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Payasam Challenge | SSF Pulikkal Division",
    description:
        "Submit Payasam Challenge orders directly by selecting your Sector and Unit hierarchy.",
};

export default async function PayasamChallengePublicPage() {
    let isClosed = false;
    try {
        const campaign = await prisma.campaign.findFirst({
            where: { slug: { contains: "payasam" } },
            select: { status: true },
        });
        if (campaign && campaign.status !== "ACTIVE") {
            isClosed = true;
        }
    } catch {}

    return (
        <main className="min-h-screen bg-[#f8faf9] py-10 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-3xl mx-auto space-y-6">
                {/* Compact Header matching Portal design */}
                <div className="text-center space-y-2">

                    <h1 className="text-2xl sm:text-3xl font- text-gray-950 tracking-tight font-sans">
                        Payasam Challenge
                    </h1>

                </div>

                {isClosed ? (
                    <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-2 shadow-2xs">
                        <p className="text-lg font-bold text-gray-900">
                            Public Order Link Closed
                        </p>
                        <p className="text-sm text-gray-500">
                            Payasam Challenge public order submission is currently closed by the administrator.
                        </p>
                    </div>
                ) : (
                    /* Order Form */
                    <Suspense
                        fallback={
                            <div className="py-16 flex justify-center items-center">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
                            </div>
                        }
                    >
                        <PayasamPublicForm />
                    </Suspense>
                )}
            </div>
        </main>
    );
}

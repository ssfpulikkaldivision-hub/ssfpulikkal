import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

function cleanStr(val: unknown): string | null {
    if (val === undefined || val === null) return null;
    const s = String(val).trim();
    return s.length > 0 ? s.slice(0, 190) : null;
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const rows = Array.isArray(body?.rows) ? body.rows : [];

        if (rows.length === 0) {
            return NextResponse.json({ error: "No rows provided" }, { status: 400 });
        }

        const data = rows.map((row: Record<string, unknown>) => ({
            slNo: cleanStr(row.slNo),
            name: cleanStr(row.name),
            mobile: cleanStr(row.mobile),
            dob: cleanStr(row.dob),
            age: cleanStr(row.age),
            sector: cleanStr(row.sector),
            unit: cleanStr(row.unit),
            educationType: cleanStr(row.educationType),
            course: cleanStr(row.course),
            institution: cleanStr(row.institution),
            job: cleanStr(row.job),
            jobLocation: cleanStr(row.jobLocation),
            jobPlace: cleanStr(row.jobPlace),
        }));

        const result = await prisma.member.createMany({
            data,
        });

        return NextResponse.json({
            success: true,
            insertedCount: result.count,
        });
    } catch (error) {
        console.error("Failed to import members:", error);
        const message = error instanceof Error ? error.message : "Failed to import members";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await request.json();
        const {
            name,
            sectorId,
            code,
            username,
            password,
            presidentName,
            presidentMobile,
            secretaryName,
            secretaryMobile,
            notes,
        } = body;

        const existing = await prisma.unit.findUnique({
            where: { id },
            include: { sector: true },
        });

        if (!existing) {
            return NextResponse.json({ error: "Unit not found" }, { status: 404 });
        }

        const data: any = {};
        if (name !== undefined) data.name = name.trim();
        if (sectorId !== undefined) data.sectorId = sectorId.trim();
        if (code !== undefined) data.code = code.trim();
        if (username !== undefined) data.username = username.trim();
        if (password !== undefined) data.password = password.trim();
        if (presidentName !== undefined) data.presidentName = presidentName.trim() || null;
        if (presidentMobile !== undefined) data.presidentMobile = presidentMobile.trim() || null;
        if (secretaryName !== undefined) data.secretaryName = secretaryName.trim() || null;
        if (secretaryMobile !== undefined) data.secretaryMobile = secretaryMobile.trim() || null;
        if (notes !== undefined) data.notes = notes.trim() || null;

        const isSectorChanging =
            data.sectorId !== undefined && data.sectorId !== existing.sectorId;

        if (!isSectorChanging) {
            const updated = await prisma.unit.update({
                where: { id },
                data,
                include: {
                    sector: true,
                },
            });

            return NextResponse.json(updated);
        }

        const targetSector = await prisma.sector.findUnique({
            where: { id: data.sectorId },
        });

        if (!targetSector) {
            return NextResponse.json(
                { error: "Target sector not found" },
                { status: 404 }
            );
        }

        const oldSectorName = existing.sector.name.trim().toLowerCase();
        const unitNameLower = existing.name.trim().toLowerCase();

        const updated = await prisma.$transaction(async (tx) => {
            const updatedUnit = await tx.unit.update({
                where: { id },
                data,
                include: { sector: true },
            });

            const candidateMembers = await tx.member.findMany({
                where: { unit: { not: null }, sector: { not: null } },
                select: { id: true, sector: true, unit: true },
            });
            const matchingMemberIds = candidateMembers
                .filter(
                    (m) =>
                        m.unit?.trim().toLowerCase() === unitNameLower &&
                        m.sector?.trim().toLowerCase() === oldSectorName
                )
                .map((m) => m.id);
            if (matchingMemberIds.length > 0) {
                await tx.member.updateMany({
                    where: { id: { in: matchingMemberIds } },
                    data: { sector: targetSector.name },
                });
            }

            const candidateCouncillors = await tx.councillor.findMany({
                select: { id: true, sector: true, unit: true },
            });
            const matchingCouncillorIds = candidateCouncillors
                .filter(
                    (c) =>
                        c.unit.trim().toLowerCase() === unitNameLower &&
                        c.sector.trim().toLowerCase() === oldSectorName
                )
                .map((c) => c.id);
            if (matchingCouncillorIds.length > 0) {
                await tx.councillor.updateMany({
                    where: { id: { in: matchingCouncillorIds } },
                    data: { sector: targetSector.name },
                });
            }

            const candidateSubmissions = await tx.campaignSubmission.findMany({
                select: { id: true, unitId: true, unitName: true, sectorName: true },
            });
            const matchingSubmissionIds = candidateSubmissions
                .filter(
                    (s) =>
                        s.unitId === existing.id ||
                        (s.unitName?.trim().toLowerCase() === unitNameLower &&
                            s.sectorName?.trim().toLowerCase() === oldSectorName)
                )
                .map((s) => s.id);
            if (matchingSubmissionIds.length > 0) {
                await tx.campaignSubmission.updateMany({
                    where: { id: { in: matchingSubmissionIds } },
                    data: {
                        sectorId: targetSector.id,
                        sectorName: targetSector.name,
                    },
                });
            }

            await tx.payasamOrder.updateMany({
                where: { unitId: existing.id },
                data: { sectorId: targetSector.id },
            });

            return updatedUnit;
        });

        return NextResponse.json(updated);
    } catch (error: any) {
        console.error("Failed to update unit:", error);
        return NextResponse.json(
            { error: error.message || "Failed to update unit" },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        await prisma.unit.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Failed to delete unit:", error);
        return NextResponse.json(
            { error: error.message || "Failed to delete unit" },
            { status: 500 }
        );
    }
}

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await request.json();
        const targetSectorId = typeof body?.targetSectorId === "string" ? body.targetSectorId.trim() : "";

        if (!targetSectorId) {
            return NextResponse.json(
                { error: "Target sector is required" },
                { status: 400 }
            );
        }

        const existingUnit = await prisma.unit.findUnique({
            where: { id },
            include: { sector: true },
        });

        if (!existingUnit) {
            return NextResponse.json({ error: "Unit not found" }, { status: 404 });
        }

        if (existingUnit.sectorId === targetSectorId) {
            return NextResponse.json(
                { error: "Unit is already in the selected sector" },
                { status: 400 }
            );
        }

        const targetSector = await prisma.sector.findUnique({
            where: { id: targetSectorId },
        });

        if (!targetSector) {
            return NextResponse.json(
                { error: "Target sector not found" },
                { status: 404 }
            );
        }

        // Check for duplicate unit name in target sector
        const duplicateInTarget = await prisma.unit.findFirst({
            where: {
                sectorId: targetSector.id,
                name: existingUnit.name,
            },
        });

        if (duplicateInTarget) {
            return NextResponse.json(
                {
                    error: `A unit named "${existingUnit.name}" already exists in ${targetSector.name} sector.`,
                },
                { status: 409 }
            );
        }

        const oldSectorName = existingUnit.sector.name.trim().toLowerCase();
        const unitNameLower = existingUnit.name.trim().toLowerCase();

        const result = await prisma.$transaction(async (tx) => {
            // 1. Update Unit's sectorId
            const updatedUnit = await tx.unit.update({
                where: { id: existingUnit.id },
                data: { sectorId: targetSector.id },
                include: { sector: true },
            });

            // 2. Update Members (case-insensitive match on sector + unit)
            const candidateMembers = await tx.member.findMany({
                where: {
                    unit: { not: null },
                    sector: { not: null },
                },
                select: { id: true, sector: true, unit: true },
            });
            const matchingMemberIds = candidateMembers
                .filter(
                    (m) =>
                        m.unit?.trim().toLowerCase() === unitNameLower &&
                        m.sector?.trim().toLowerCase() === oldSectorName
                )
                .map((m) => m.id);

            let membersUpdated = 0;
            if (matchingMemberIds.length > 0) {
                const res = await tx.member.updateMany({
                    where: { id: { in: matchingMemberIds } },
                    data: { sector: targetSector.name },
                });
                membersUpdated = res.count;
            }

            // 3. Update Councillors (case-insensitive match on sector + unit)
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

            let councillorsUpdated = 0;
            if (matchingCouncillorIds.length > 0) {
                const res = await tx.councillor.updateMany({
                    where: { id: { in: matchingCouncillorIds } },
                    data: { sector: targetSector.name },
                });
                councillorsUpdated = res.count;
            }

            // 4. Update CampaignSubmissions (by unitId or by sectorName + unitName)
            const candidateSubmissions = await tx.campaignSubmission.findMany({
                select: { id: true, unitId: true, unitName: true, sectorName: true },
            });
            const matchingSubmissionIds = candidateSubmissions
                .filter(
                    (s) =>
                        s.unitId === existingUnit.id ||
                        (s.unitName?.trim().toLowerCase() === unitNameLower &&
                            s.sectorName?.trim().toLowerCase() === oldSectorName)
                )
                .map((s) => s.id);

            let submissionsUpdated = 0;
            if (matchingSubmissionIds.length > 0) {
                const res = await tx.campaignSubmission.updateMany({
                    where: { id: { in: matchingSubmissionIds } },
                    data: {
                        sectorId: targetSector.id,
                        sectorName: targetSector.name,
                    },
                });
                submissionsUpdated = res.count;
            }

            // 5. Update PayasamOrders (by unitId)
            const payasamRes = await tx.payasamOrder.updateMany({
                where: { unitId: existingUnit.id },
                data: { sectorId: targetSector.id },
            });

            return {
                updatedUnit,
                counts: {
                    members: membersUpdated,
                    councillors: councillorsUpdated,
                    campaignSubmissions: submissionsUpdated,
                    payasamOrders: payasamRes.count,
                },
            };
        });

        return NextResponse.json({
            success: true,
            unit: result.updatedUnit,
            counts: result.counts,
        });
    } catch (error: any) {
        console.error("Failed to transfer unit:", error);
        return NextResponse.json(
            { error: error.message || "Failed to transfer unit" },
            { status: 500 }
        );
    }
}

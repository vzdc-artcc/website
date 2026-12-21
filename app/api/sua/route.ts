import prisma from "@/lib/db";

export async function GET() {

    await prisma.suaBlock.deleteMany({
        where: {
            end: {
                lt: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
            },
        },
    })

    const suas = await prisma.suaBlock.findMany({
        include: {
            airspace: true,
            user: {
                select: {
                    cid: true,
                },
            },
        },
        where: {
            // the blocks that have not ended yet, also those that started already, and start within 2 hours
            start: {
                lte: new Date(Date.now() + 2 * 60 * 60 * 1000),
            },
            end: {
                gte: new Date(),
            },
        },
        omit: {
            userId: true,
        },
        orderBy: {
            start: 'desc',
        },
        take: 10,
    });

    return Response.json(suas);
}

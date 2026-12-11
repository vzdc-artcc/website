import prisma from "@/lib/db";
import {getFileUrl} from "@/lib/files";

export async function GET() {
    const files = await prisma.file.findMany({
        select: {
            key: true,
            name: true,
            updatedAt: true,
        },
    });

    return Response.json(
        files.map((f) => ({
            ...f,
            url: getFileUrl(f.key),
        }))
    );
}
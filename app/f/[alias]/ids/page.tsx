import prisma from "@/lib/db";
import {notFound, redirect} from "next/navigation";
import {getFileUrl} from "@/lib/files";

export default async function Page({params}: { params: Promise<{ alias: string }>, }) {

    const {alias} = await params;

    const file = await prisma.file.findUnique({
        where: {alias},
        select: {id: true, key: true,},
    });

    if (!file) {
        notFound();
    }

    redirect(getFileUrl(file.key));
}
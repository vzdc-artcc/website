import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import OrderList from "@/components/Order/OrderList";
import {updateFileOrder} from "@/actions/files";
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page({params}: { params: Promise<{ categoryId: string }> }) {
    await verifyPagePermission(isStaff);

    const {categoryId} = await params;
    const fileCategory = await prisma.fileCategory.findUnique({
        where: {id: categoryId},
        select: {
            id: true,
            name: true,
            files: {
                select: {
                    id: true,
                    name: true,
                    order: true,
                },
                orderBy: {
                    order: 'asc',
                },
            },
        },
    });

    if (!fileCategory) {
        notFound();
    }

    const {files} = fileCategory;

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>File Category Order - {fileCategory.name}</Typography>
                <OrderList items={files.map((fc) => ({
                    id: fc.id,
                    name: fc.name,
                    order: fc.order,
                }))} onSubmit={updateFileOrder.bind(null, fileCategory.id)}/>
            </CardContent>
        </Card>
    );
}
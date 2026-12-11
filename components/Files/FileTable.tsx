import React from 'react';
import {File} from '@/generated/prisma/browser';
import {IconButton, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow} from "@mui/material";
import Link from "next/link";
import {Edit, OpenInNew} from "@mui/icons-material";
import FileDeleteButton from "@/components/Files/FileDeleteButton";
import {getFileUrl} from "@/lib/files";

export default async function FileTable({files, admin, ids = true,}: {
    files: File[],
    admin?: boolean,
    ids?: boolean,
}) {

    return (
        <TableContainer sx={{}}>
            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>Name</TableCell>
                        {admin && <TableCell>Alias</TableCell>}
                        <TableCell>Description</TableCell>
                        <TableCell>Updated At (UTC)</TableCell>
                        {admin && <TableCell>Actions</TableCell>}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {files.map((file) => (
                        <TableRow key={file.id}>
                            <TableCell>
                                <Link href={ids ? getFileUrl(file.key) : `/publications/${file.id}`}
                                      target={ids ? '_self' : '_blank'}
                                      style={{color: file.highlightColor || 'inherit', textDecoration: 'none'}}>
                                    <Stack direction="row" sx={{
                                        alignItems: "center"
                                    }}>
                                        {file.name}
                                        {!ids && <OpenInNew fontSize="small"/>}
                                    </Stack>
                                </Link>
                            </TableCell>
                            {admin && <TableCell>{file.alias}</TableCell>}
                            <TableCell>{file.description}</TableCell>
                            <TableCell>{file.updatedAt.toUTCString()}</TableCell>
                            {admin && <TableCell>
                                <Link href={`/admin/files/${file.categoryId}/${file.id}`}
                                      style={{color: file.highlightColor || 'inherit',}}>
                                    <IconButton>
                                        <Edit/>
                                    </IconButton>
                                </Link>
                                <FileDeleteButton file={{id: file.id, name: file.name,}}/>
                            </TableCell>}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );
}
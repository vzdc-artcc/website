import React from 'react';
import {Card, CardContent, IconButton, Stack, Tooltip, Typography} from "@mui/material";
import Link from "next/link";
import {StackedLineChart} from "@mui/icons-material";
import {getControllerHours} from "@/lib/hours";

export default async function HomeTopControllers() {
    const now = new Date();

    const top3Controllers = await getControllerHours({
        year: now.getUTCFullYear(),
        month: now.getUTCMonth(),
    }, 3);

    return (
        <Stack direction="column" spacing={1}>
            {top3Controllers.map((controller, idx) => (
                <Card elevation={0} key={controller.user.cid}>
                    <CardContent>
                        <Stack direction="row" spacing={1} sx={{
                            alignItems: "center"
                        }}>
                            <Typography
                                variant="h5">{idx + 1} - {controller.user.preferredName || `${controller.user.firstName} ${controller.user.lastName}`}</Typography>
                            <Tooltip title="View Statistics for this controller">
                                <Link
                                    href={`/controllers/statistics/${now.getUTCFullYear()}/-/${controller.user.cid}`}
                                    style={{color: 'inherit', textDecoration: 'none',}}>
                                    <IconButton size="large">
                                        <StackedLineChart fontSize="large"/>
                                    </IconButton>
                                </Link>
                            </Tooltip>
                        </Stack>
                        <Typography
                            variant="subtitle2">{controller.total.toPrecision(3)} hours</Typography>
                    </CardContent>
                </Card>
            ))}
        </Stack>
    );
}

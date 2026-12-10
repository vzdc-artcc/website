import React from 'react';
import {Box, Card, CardContent, Grid, IconButton, Stack, Tooltip, Typography} from "@mui/material";
import Link from "next/link";
import {StackedLineChart} from "@mui/icons-material";
import {getRating} from "@/lib/vatsim";
import {ControllerHours} from "@/lib/hours";

// the top controllers of a time frame, linking to their statistics for the same time frame
export default function TopControllerCards({controllers, basePath}: {
    controllers: ControllerHours[],
    basePath: string,
}) {
    return controllers.map((controller, idx) => (
        <Grid
            key={controller.user.cid}
            size={{
                xs: 30,
                md: 10
            }}>
            <Card>
                <CardContent>
                    <Box sx={{mb: 2,}}>
                        <Stack direction="row" spacing={1} sx={{
                            alignItems: "center"
                        }}>
                            <Typography
                                variant="h5">{idx + 1} - {controller.user.preferredName || `${controller.user.firstName} ${controller.user.lastName}`}</Typography>
                            <Tooltip title="View Statistics for this controller">
                                <Link href={`${basePath}/${controller.user.cid}`}>
                                    <IconButton size="large">
                                        <StackedLineChart fontSize="large"/>
                                    </IconButton>
                                </Link>
                            </Tooltip>
                        </Stack>
                        <Typography
                            variant="subtitle2">{controller.user.preferredName && `${controller.user.firstName} ${controller.user.lastName}`}</Typography>
                        <Typography
                            variant="body1">{getRating(controller.user.rating)} • {controller.user.cid}</Typography>
                    </Box>
                    <Typography variant="h6">{controller.total.toPrecision(3)} hours</Typography>
                </CardContent>
            </Card>
        </Grid>
    ));
}

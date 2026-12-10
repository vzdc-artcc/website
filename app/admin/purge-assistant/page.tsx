import React from 'react';
import {Card, CardContent, Stack, Typography} from "@mui/material";
import prisma from "@/lib/db";
import PurgeAssistantTable from "@/components/PurgeAssistant/PurgeAssistantTable";
import RosterPurgeSelectionForm from "@/components/PurgeAssistant/RosterPurgeSelectionForm";
import {redirect} from "next/navigation";
import ErrorCard from "@/components/Error/ErrorCard";
import {isStaff, verifyPagePermission} from "@/lib/permissions";
import {getSessionHours} from "@/lib/training";

export default async function Page(
    props: {
        searchParams: Promise<{
            startMonth: string,
            endMonth: string,
            maxHours: string,
            maxTrainingHours: string,
            year: string,
            includeLoas: string,
        }>,
    }
) {
    const session = await verifyPagePermission(isStaff);

    const searchParams = await props.searchParams;

    if (!searchParams.startMonth || !searchParams.endMonth || !searchParams.maxHours || !searchParams.year) {
        redirect(`/admin/purge-assistant?startMonth=0&endMonth=11&maxHours=3&year=${new Date().getFullYear()}&includeLoas=false`);
    }

    const startMonth = parseInt(searchParams.startMonth);
    const endMonth = parseInt(searchParams.endMonth);
    const maxHours = parseInt(searchParams.maxHours);
    const year = parseInt(searchParams.year);
    const includeLoas = searchParams.includeLoas === 'true';

    if ([startMonth, endMonth, maxHours, year].some(isNaN) || startMonth < 0 || endMonth > 11 || startMonth > endMonth) {
        return <ErrorCard heading="Roster Purge Assistant" message="Invalid bounds."/>
    }

    // from the first day of the start month up to (not including) the first day after the end month
    const start = new Date(Date.UTC(year, startMonth, 1));
    const end = new Date(Date.UTC(year, endMonth + 1, 1));
    const sessionInRange = {
        where: {
            start: {
                gte: start,
                lt: end,
            },
        },
        select: {
            start: true,
            end: true,
        },
    };

    const controllers = await prisma.user.findMany({
        where: {
            controllerStatus: {
                not: "NONE",
            },
            // controllers who joined after the range are not purged for it
            joinDate: {
                lt: end,
            },
            // do not show OBS with a training assignment request
            NOT: {
                rating: 1,
                trainingAssignmentRequestStudent: {
                    isNot: null,
                },
            },
            ...(!includeLoas && {
                loas: {
                    none: {
                        status: "APPROVED",
                    },
                },
            }),
        },
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
            email: true,
            rating: true,
            joinDate: true,
            controllerStatus: true,
            log: {
                select: {
                    months: {
                        where: {
                            year,
                            month: {
                                gte: startMonth,
                                lte: endMonth,
                            },
                        },
                    },
                },
            },
            trainingSessionsGiven: sessionInRange,
            trainingSessions: sessionInRange,
            _count: {
                select: {
                    changesSeen: {
                        where: {
                            timestamp: {
                                lt: end,
                            },
                        },
                    },
                    changesUnseen: {
                        where: {
                            timestamp: {
                                lt: end,
                            },
                        },
                    },
                },
            },
        },
    });

    // the hours controlling, training and being trained in the range
    const condensedControllers = controllers.map((controller) => {
        const totalHours = controller.log?.months.reduce((sum, month) => sum + month.deliveryHours + month.groundHours + month.towerHours + month.approachHours + month.centerHours, 0) || 0;
        const totalTrainerHours = getSessionHours(controller.trainingSessionsGiven);
        const totalTrainingHours = getSessionHours(controller.trainingSessions);

        return {
            id: controller.id,
            controller: `${controller.firstName} ${controller.lastName}`,
            cid: controller.cid,
            email: controller.email,
            rating: controller.rating,
            joinDate: controller.joinDate,
            homeController: controller.controllerStatus === "HOME",
            totalHours,
            totalTrainerHours,
            totalTrainingHours,
            openBroadcasts: controller._count.changesSeen + controller._count.changesUnseen,
        };
    }).filter((data) => data.openBroadcasts > 0 || data.totalHours + data.totalTrainerHours + data.totalTrainingHours < maxHours);

    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography
                        variant="h5"
                        sx={{
                            fontWeight: "bold",
                            p: 2,
                            border: 4,
                            borderColor: 'red',
                            borderRadius: '8px'
                        }}>Roster Purge Assistant</Typography>
                    <RosterPurgeSelectionForm startMonth={startMonth} endMonth={endMonth}
                                              maxHours={maxHours} year={year}
                                              includeLoas={includeLoas}/>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Typography variant="h6">Found {condensedControllers.length} Combined Controller(s)</Typography>
                    <PurgeAssistantTable controllers={condensedControllers} userId={session.user.id}
                                         canPurge={session.user.staffPositions.some((sp) => ["ATM", "DATM"].includes(sp))}/>
                </CardContent>
            </Card>
        </Stack>
    );
}

import {getOpsPlanEvent} from "@/lib/opsPlan";
import {notFound} from "next/navigation";
import {Box, Divider, Paper, Skeleton, Typography} from "@mui/material";
import { Suspense } from "react";
import OpsPlanView from "@/components/OpsPlan/OpsPlanView";
import OpsPlanFiles from "@/components/OpsPlan/OpsPlanFiles";

type Params = { params: Promise<{ id: string }> };

export default async function Page({ params }: Params) {
    const { id } = await params;

    // OpsPlanView reuses this query
    const event = await getOpsPlanEvent(id, true);

    if (!event) return notFound();
    if (event.hidden || event.archived) return notFound();

    if (event.opsPlanPublished) {
        return (
            <Box sx={{ px: 2, py: 3 }}>
                <Paper elevation={2} sx={{ p: 4 }}>
                    <OpsPlanView eventId={event.id} publishedOnly/>
                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ mt: 3 }}>
                        <Suspense fallback={<Skeleton variant="rounded" height={120} />}>
                            <OpsPlanFiles eventId={event.id} />
                        </Suspense>
                    </Box>
                </Paper>
            </Box>
        );
    }

    return (
        <Box sx={{ px: 2, py: 6, display: "flex", justifyContent: "center" }}>
            <Paper
                elevation={1}
                sx={{
                    maxWidth: 900,
                    width: "100%",
                    p: 4,
                }}
            >
                <Typography variant="h5" gutterBottom>
                    OPS Plan Not Published
                </Typography>

                <Typography variant="body1" sx={{ mt: 1 }}>
                    The OPS Plan for {event.name} has not been published yet.
                </Typography>

                <Typography
                    variant="body2"
                    sx={{
                        color: "text.secondary",
                        mt: 2
                    }}>
                    Event staff are still preparing the OPS Plan. Once the OPS Plan is published it will be available
                    here for you to view. If you believe this is an error or you need access sooner, please contact
                    the event organizers.
                </Typography>
            </Paper>
        </Box>
    );
}

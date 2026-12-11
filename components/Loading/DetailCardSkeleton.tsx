import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";

// a detail page: its title, its fields in two columns, and the decision form under them when it has one
export default function DetailCardSkeleton({title, fields = 6, formFields,}: {
    title?: string,
    fields?: number,
    formFields?: number,
}) {
    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>{title || <Skeleton width="30%"/>}</Typography>
                <Grid container columns={2} spacing={2} sx={{mt: 2, mb: formFields ? 4 : 0,}}>
                    {Array.from({length: fields}, (_, idx) => (
                        <Grid key={idx} size={{xs: 2, md: 1,}}>
                            <Skeleton width="30%"/>
                            <Skeleton width="60%"/>
                        </Grid>
                    ))}
                </Grid>
                {formFields && <FormSkeleton fields={formFields}/>}
            </CardContent>
        </Card>
    );
}

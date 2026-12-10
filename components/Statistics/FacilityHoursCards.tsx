import React from 'react';
import {Card, CardContent, Grid, Typography} from "@mui/material";
import {FacilityHours, getTotal} from "@/lib/hours";

// one card per facility and the total, in a 30 column grid
export default function FacilityHoursCards({hours}: { hours: FacilityHours, }) {
    const cards = [
        {label: 'Delivery Hours', value: hours.deliveryHours},
        {label: 'Ground Hours', value: hours.groundHours},
        {label: 'Tower Hours', value: hours.towerHours},
        {label: 'TRACON Hours', value: hours.approachHours},
        {label: 'Center Hours', value: hours.centerHours},
        {label: 'Total Hours', value: getTotal(hours)},
    ];

    return cards.map((card) => (
        <Grid
            key={card.label}
            size={{
                xs: 30,
                sm: 15,
                md: 5
            }}>
            <Card>
                <CardContent>
                    <Typography>{card.label}</Typography>
                    <Typography variant="h6">{card.value.toPrecision(3)} hours</Typography>
                </CardContent>
            </Card>
        </Grid>
    ));
}

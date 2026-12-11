import React from 'react';
import EventStatisticsInformation from "@/components/EventStatistics/EventStatisticsInformation";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ cid: string, }>, }) {
    await verifyPagePermission(isEventStaff);

    const params = await props.params;

    const {cid} = params;

    return (
        <EventStatisticsInformation cid={cid}/>
    );
}

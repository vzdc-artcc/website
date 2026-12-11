import React from 'react';
import AdminControllerInformation from "@/components/Controller/AdminControllerInformation";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ cid: string, }>, }) {
    await verifyPagePermission(isStaff);

    const params = await props.params;

    const {cid} = params;

    return (
        <AdminControllerInformation cid={cid}/>
    );
}
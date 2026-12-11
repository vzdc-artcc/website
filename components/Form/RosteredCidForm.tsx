import React, {Suspense} from 'react';
import {Skeleton} from "@mui/material";
import CidForm from "@/components/Form/CidForm";
import {getRosteredUserOptions} from "@/lib/user";

async function RosteredCidFormLoader({basePath}: { basePath: string, }) {
    const controllers = await getRosteredUserOptions();

    return <CidForm basePath={basePath} controllers={controllers}/>;
}

// the controller list streams in, so the page under the selector does not wait for it
export default function RosteredCidForm({basePath}: { basePath: string, }) {
    return (
        <Suspense fallback={<Skeleton variant="rounded" height={56}/>}>
            <RosteredCidFormLoader basePath={basePath}/>
        </Suspense>
    );
}

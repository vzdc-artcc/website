import {ReactNode} from "react";
import Watermark from "@/components/Watermark/Watermark";
import {getSession} from "@/lib/permissions";

// Marks private pages with the CID of the person viewing them, so that a leaked screenshot can be traced.
export default async function CidWatermark({children}: { children: ReactNode, }) {
    const session = await getSession();

    if (!session) {
        return children;
    }

    return (
        <Watermark text={session.user.cid}>
            {children}
        </Watermark>
    );
}

import {ReactNode} from "react";
import ScreenshotWatermark from "@/components/Watermark/ScreenshotWatermark";
import {getSession} from "@/lib/permissions";

// Marks private pages with the CID of the person viewing them and the time, so that a leaked screenshot can be traced.
export default async function CidWatermark({children}: { children: ReactNode, }) {
    const session = await getSession();

    if (!session) {
        return children;
    }

    return (
        <ScreenshotWatermark text={session.user.cid} initialTime={new Date()}>
            {children}
        </ScreenshotWatermark>
    );
}

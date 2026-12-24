import { NextResponse } from "next/server";
import { getSession } from "@/lib/permissions";
import { unlinkDiscord } from "@/actions/discordLink";

export async function POST() {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
    try {
        await unlinkDiscord(session.user.id);
        return NextResponse.json({ ok: true });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        return NextResponse.json({ ok: false, error: message }, { status: 500 });
    }
}
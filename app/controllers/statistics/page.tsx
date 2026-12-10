import {redirect, RedirectType} from "next/navigation";

export default async function Page() {
    const now = new Date();

    redirect(`/controllers/statistics/${now.getUTCFullYear()}/${now.getUTCMonth()}`, RedirectType.replace);
}

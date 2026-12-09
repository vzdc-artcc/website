import {redirect, RedirectType} from "next/navigation";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isTrainingStaff);

    const year = new Date().getFullYear().toString();
    const month = new Date().getMonth().toString();

    redirect(`/training/statistics/${year}/${month}`, RedirectType.replace);
}
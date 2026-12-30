'use server';

import {after} from "next/server";
import {UTApi} from "uploadthing/server";
import {log} from "@/actions/lib/log";
import {getFileUrl, getImageError} from "@/lib/files";
import {isEventStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";

const ut = new UTApi();

// the forms with a markdown editor belong to staff, training staff or event staff
export const uploadMarkdownImage = async (formData: FormData): Promise<{ url?: string, errors?: { message: string }[] }> => {
    await verifyPermission((user) => isTrainingStaff(user) || isEventStaff(user));

    const image = formData.get('image');
    if (!(image instanceof File)) {
        return {errors: [{message: 'No image was provided.'}]};
    }

    const error = getImageError(image);
    if (error) {
        return {errors: [{message: error}]};
    }

    const res = await ut.uploadFiles(image);
    if (!res.data) {
        return {errors: [{message: 'Failed to upload the image.'}]};
    }

    const {key} = res.data;
    after(async () => {
        await log("CREATE", "FILE", `Uploaded image ${image.name} (${key}) in a markdown editor.`);
    });

    return {url: getFileUrl(key)};
}

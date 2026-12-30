'use server';

import {after} from "next/server";
import {UTApi, UTFile} from "uploadthing/server";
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

    // the prefix tells these images apart from the other files on UploadThing (banners, publications), so that unused
    // ones can be found later
    const file = new UTFile([image], image.name, {type: image.type, customId: `md-${crypto.randomUUID()}`,});
    const res = await ut.uploadFiles(file);
    if (!res.data) {
        return {errors: [{message: 'Failed to upload the image.'}]};
    }

    const {key} = res.data;
    after(async () => {
        await log("CREATE", "FILE", `Uploaded image ${image.name} (${key}) in a markdown editor.`);
    });

    return {url: getFileUrl(key)};
}

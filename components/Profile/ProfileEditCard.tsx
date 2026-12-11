'use client';
import React from 'react';
import type {ProfileEditUser} from "@/lib/user";
import {Autocomplete, Card, CardContent, Divider, Stack, Switch, TextField, Tooltip} from "@mui/material";
import {getRating} from "@/lib/vatsim";
import {toast} from "react-toastify";
import {updateCurrentProfile} from "@/actions/profile";
import {useRouter} from "next/navigation";
import FormSaveButton from "@/components/Form/FormSaveButton";
import FormControlLabel from '@mui/material/FormControlLabel';

// the session user leaves empty fields undefined, the database leaves them null
type ProfileEditCardUser = { [K in keyof ProfileEditUser]?: ProfileEditUser[K] } & Pick<ProfileEditUser, 'id' | 'cid' | 'rating'>;

export default function ProfileEditCard({user, admin = false}: {
    user: ProfileEditCardUser,
    admin?: boolean,
}) {

    const router = useRouter();

    const handleSubmit = async (formData: FormData) => {
        const error = await updateCurrentProfile(user.id, {
            preferredName: formData.get('preferredName') as string,
            bio: formData.get('bio') as string,
            operatingInitials: admin ? formData.get('operatingInitials') as string || user.operatingInitials || undefined : undefined,
            newEventNotifications: formData.get('newEventNotifications') === 'on',
            timezone: formData.get('timezone') as string,
        });

        if (error) {
            toast(error, {type: 'error'});
            return;
        }

        toast('Profile updated successfully!', {type: 'success'});
        router.push(admin ? `/admin/controller/${user.cid}` : '/profile/overview');
    }

    const timezones = Intl.supportedValuesOf("timeZone");

    return (
        <Card>
            <CardContent>
                <form action={handleSubmit}>
                    <Stack direction="column" spacing={2}>
                        <TextField fullWidth disabled variant="filled" label="Name" value={user.fullName}/>
                        <TextField fullWidth disabled variant="filled" label="VATSIM CID" value={user.cid}/>
                        <TextField fullWidth disabled variant="filled" label="Rating" value={getRating(user.rating)}/>
                        <Autocomplete
                            options={timezones}
                            defaultValue={user.timezone || ""}
                            renderInput={(params) => (
                                <TextField {...params} label="Timezone" variant="filled" name="timezone"/>
                            )}
                        />
                        <Divider/>
                        <TextField fullWidth variant="filled" name="preferredName" label="Preferred Name"
                                   defaultValue={user.preferredName || ''}/>
                        <TextField fullWidth multiline rows={5} variant="filled" name="bio" label="Bio"
                                   defaultValue={user.bio || ''}/>
                        {admin &&
                            <TextField variant="filled" name="operatingInitials" label="Operating Initials"
                                       helperText="Initials are automatically converted to uppercase on submit."
                                       defaultValue={user.operatingInitials || ''}/>
                        }
                        <FormControlLabel name="newEventNotifications" control={<Switch defaultChecked={!!user.newEventNotifications} />} label="Receive NEW event notifications" />
                        <Tooltip  title={'As of now, this feature is DISABLED! Once implemented, toggling this off will remove you from any email notifications send from this site.'}  placement="top-start">
                            <FormControlLabel name="receiveEmail" checked disabled control={<Switch />} label="Receive non-urgent emails" />
                        </Tooltip>
                        <FormSaveButton />
                    </Stack>
                </form>
            </CardContent>
        </Card>
    );
}
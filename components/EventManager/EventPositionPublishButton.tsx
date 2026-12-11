'use client';
import {publishEventPosition, unpublishEventPosition} from "@/actions/eventPosition";
import {Publish, Unpublished} from "@mui/icons-material";
import {IconButton, Tooltip} from "@mui/material";
import {toast} from "react-toastify";

export default function EventPositionPublishButton({position}: { position: { id: string, published: boolean, }, }) {

    const handleClick = async () => {
        if (position.published) {
            await unpublishEventPosition(position.id);
            toast.success('Position unpublished successfully!');
            return;
        }

        const {errors} = await publishEventPosition(position.id);

        if (errors) {
            toast.error(errors.map((error) => error.message).join('.  '));
            return;
        }

        toast.success('Position published successfully!');
    }

    return (
        <Tooltip title={`${position.published ? 'Unp' : 'P'}ublish Position`}>
            <IconButton onClick={handleClick}>
                {position.published ? <Unpublished/> : <Publish/>}
            </IconButton>
        </Tooltip>
    );
}

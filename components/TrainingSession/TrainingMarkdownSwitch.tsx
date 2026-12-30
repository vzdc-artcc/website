import React from 'react';
import {Card, CardContent, Typography,} from "@mui/material";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import {TrainingSession} from "@/generated/prisma/browser"

export default function TrainingMarkdownSwitch({trainingSession, trainerView}: { trainingSession:TrainingSession ,trainerView?: boolean }){

    return(
        <>
            <Card variant="outlined">
                <CardContent>
                    <Typography variant="h6">Comments</Typography>
                    {trainingSession.enableMarkdown ? <MarkdownContent>{trainingSession.additionalComments || 'N/A'}</MarkdownContent> : <Typography variant="body1" sx={{marginTop:"16px",marginBottom:"16px", whiteSpace:"pre-wrap"}}>{trainingSession.additionalComments || 'N/A'}</Typography>}
                </CardContent>
            </Card>
            {trainerView &&
                <Card variant="outlined">
                    <CardContent>
                        <Typography variant="h6">Trainer Comments</Typography>
                        {trainingSession.enableMarkdown ? <MarkdownContent>{trainingSession.trainerComments || 'N/A'}</MarkdownContent> : <Typography variant="body1" sx={{marginTop:"16px",marginBottom:"16px", whiteSpace:"pre-wrap"}}>{trainingSession.trainerComments || 'N/A'}</Typography>}
                    </CardContent>
                </Card>
            }
        </>
    )
}
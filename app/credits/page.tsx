import {Avatar, Box, Button, Card, CardActionArea, CardContent, Grid, Stack, Typography} from "@mui/material";
import {GitHub} from "@mui/icons-material";

const REPOSITORY_URL = 'https://github.com/vZDC-ARTCC/website';

type Contributor = { name: string, github: string, };

const MAIN_CONTRIBUTOR: Contributor = {name: 'Aneesh Reddy', github: 'beabravedude',};

const CONTRIBUTORS: Contributor[] = [
    {name: 'Carson Berget', github: 'Vainnor',},
    {name: 'Harry Xu', github: 'harryxu2626',},
    {name: 'Leo Roberts', github: 'monty23monty',},
];

export default function Page() {

    return (
        <Stack direction="column" spacing={4}>
            <Card>
                <CardContent>
                    <Stack direction={{xs: 'column', sm: 'row',}} spacing={2}
                           sx={{justifyContent: 'space-between', alignItems: {xs: 'flex-start', sm: 'center',},}}>
                        <Box>
                            <Typography variant="h5" component="h1">Credits</Typography>
                            <Typography color="textSecondary">The people who built the vZDC website.</Typography>
                        </Box>
                        <Button variant="outlined" color="inherit" startIcon={<GitHub/>}
                                href={`${REPOSITORY_URL}/commits`} target="_blank" rel="noopener noreferrer"
                                sx={{flexShrink: 0,}}>
                            Commit history
                        </Button>
                    </Stack>
                </CardContent>
            </Card>
            <Box>
                <Typography variant="h6" component="h2" gutterBottom>Main Contributor</Typography>
                <ContributorCard contributor={MAIN_CONTRIBUTOR} featured/>
            </Box>
            <Box>
                <Typography variant="h6" component="h2" gutterBottom>Contributors</Typography>
                <Grid container spacing={2}>
                    {CONTRIBUTORS.map((contributor) => (
                        <Grid key={contributor.github} size={{xs: 12, md: 4,}}>
                            <ContributorCard contributor={contributor}/>
                        </Grid>
                    ))}
                </Grid>
            </Box>
        </Stack>
    );
}

function ContributorCard({contributor, featured}: { contributor: Contributor, featured?: boolean, }) {

    const avatarSize = featured ? {xs: 80, sm: 120,} : 64;

    return (
        <Card sx={featured ? {borderLeft: 6, borderColor: 'primary.main',} : undefined}>
            <CardActionArea href={`https://github.com/${contributor.github}`} target="_blank"
                            rel="noopener noreferrer">
                <CardContent sx={featured ? {p: {xs: 2, sm: 4,},} : undefined}>
                    <Stack direction="row" spacing={featured ? 3 : 2} sx={{alignItems: 'center',}}>
                        <Avatar src={`https://github.com/${contributor.github}.png?size=240`} alt=""
                                sx={{width: avatarSize, height: avatarSize,}}/>
                        <Box sx={{minWidth: 0,}}>
                            <Typography variant={featured ? 'h4' : 'h6'} component="h3"
                                        noWrap={!featured}>{contributor.name}</Typography>
                            <Stack direction="row" spacing={0.75}
                                   sx={{alignItems: 'center', color: 'text.secondary',}}>
                                <GitHub sx={{fontSize: featured ? 20 : 16,}}/>
                                <Typography variant={featured ? 'body1' : 'body2'}
                                            noWrap>{contributor.github}</Typography>
                            </Stack>
                        </Box>
                    </Stack>
                </CardContent>
            </CardActionArea>
        </Card>
    );
}

import {Avatar, Box, Button, Card, CardActionArea, CardContent, Grid, Stack, Typography} from "@mui/material";
import {GitHub} from "@mui/icons-material";

const REPOSITORY_URL = 'https://github.com/vZDC-ARTCC/website';

const CONTRIBUTORS = [
    {name: 'Aneesh Reddy', github: 'beabravedude',},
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
                <Typography variant="h6" component="h2" gutterBottom>Main Contributors</Typography>
                <Grid container spacing={2}>
                    {CONTRIBUTORS.map(({name, github}) => (
                        <Grid key={github} size={{xs: 12, sm: 6, lg: 3,}}>
                            <Card sx={{height: '100%',}}>
                                <CardActionArea href={`https://github.com/${github}`} target="_blank"
                                                rel="noopener noreferrer" sx={{height: '100%',}}>
                                    <CardContent>
                                        <Stack direction="row" spacing={2} sx={{alignItems: 'center',}}>
                                            <Avatar src={`https://github.com/${github}.png?size=160`} alt=""
                                                    sx={{width: 64, height: 64,}}/>
                                            <Box sx={{minWidth: 0,}}>
                                                <Typography variant="h6" component="h3" noWrap>{name}</Typography>
                                                <Stack direction="row" spacing={0.75}
                                                       sx={{alignItems: 'center', color: 'text.secondary',}}>
                                                    <GitHub sx={{fontSize: 16,}}/>
                                                    <Typography variant="body2" noWrap>{github}</Typography>
                                                </Stack>
                                            </Box>
                                        </Stack>
                                    </CardContent>
                                </CardActionArea>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            </Box>
        </Stack>
    );
}

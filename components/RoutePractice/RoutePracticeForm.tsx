"use client";
import React from "react";
import {
    Box,
    Button,
    Checkbox,
    FormControl,
    FormControlLabel,
    FormGroup,
    FormLabel,
    Grid,
    TextField,
    Typography,
} from "@mui/material";
import {CSSObject, Theme} from "@mui/material/styles";
import {toast} from "react-toastify";
import generateRandomFlightPlan from "@/components/RoutePractice/RandomFlightPlan";

// the theme uses CSS variables, so palette.mode is always the default and the dark colours need applyStyles
const planTextSx = (theme: Theme): CSSObject => ({
    color: 'black',
    ...theme.applyStyles('dark', {color: 'skyblue',}),
});

const fieldSx = (theme: Theme): CSSObject => ({
    "& .MuiInputBase-input": planTextSx(theme),
});

const centeredFieldSx = (theme: Theme): CSSObject => ({
    "& .MuiInputBase-input": {
        textAlign: "center",
        ...planTextSx(theme),
    },
});

export default function RoutePracticeForm({
  initialPlan,
}: {
  initialPlan: any;
}) {
  const [flightPlan, setFlightPlan] = React.useState<any>(initialPlan);
  const [repeatedError, setRepeatedError] = React.useState<number>(0);

  React.useEffect(() => {
    setFlightPlan(generateRandomFlightPlan());
  }, []);

  const [checkboxes, setCheckboxes] = React.useState({
    alt: false,
    eq: false,
    rte: false,
  });

  const [correct, setCorrect] = React.useState(0);
  const [incorrect, setIncorrect] = React.useState(0);

  React.useEffect(() => {
    if (repeatedError > 2) {
      const infoMessage = [
        flightPlan.iafdof && "Altitude",
        flightPlan.wrongRoute && "Route",
        flightPlan.missingTransition && "SID",
        flightPlan.wrongEq && "Equipment Suffix",
      ]
        .filter(Boolean)
        .join(" / ");
  
      const finalMessage = infoMessage ? "Double check: " + infoMessage : "";
      toast.info(finalMessage, { autoClose: 2000, pauseOnFocusLoss: false });
    }
  }, [repeatedError, flightPlan]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setCheckboxes({
      ...checkboxes,
      [event.target.name]: event.target.checked,
    });
  };

  const handleNoErrors = () => {
    if (flightPlan.iafdof || flightPlan.wrongEq || flightPlan.wrongRoute) {
      toast.error("Sorry, this flight plan is incorrect", {
        autoClose: 2000,
        pauseOnFocusLoss: false,
      });
      setIncorrect(prev => prev + 1);

      setRepeatedError(prev => prev + 1);
    } else {
      setFlightPlan(generateRandomFlightPlan());
      toast.success("The flight plan was correct!", {
        autoClose: 2000,
        pauseOnFocusLoss: false,
      });
      setCorrect(prev => prev + 1);
      setRepeatedError(0);
    }
  };

  const handleSubmit = () => {
    if (
      checkboxes.alt === flightPlan.iafdof &&
      checkboxes.eq === flightPlan.wrongEq &&
      checkboxes.rte ===
        (!!flightPlan.wrongRoute || flightPlan.missingTransition)
    ) {
      setFlightPlan(generateRandomFlightPlan());
      setCheckboxes({ alt: false, eq: false, rte: false });
      toast.success("You caught all the errors!", {
        autoClose: 2000,
        pauseOnFocusLoss: false,
      });
      setCorrect(prev => prev + 1);
      setRepeatedError(0);
    } else {
      toast.error("Sorry, that's not the correct error(s)", {
        autoClose: 2000,
        pauseOnFocusLoss: false,
      });
      setIncorrect(prev => prev + 1);

      setRepeatedError(prev => prev + 1);
    }
  };

  return (
    <Box>
        <Grid
            container
            spacing={2}
            columns={8}
            sx={(theme) => ({
                py: '20px',
                ...theme.applyStyles('dark', {background: 'black',}),
            })}
        >
            <Grid size={1}>
                <Typography align="center">AID</Typography>
                <Typography align="center" sx={planTextSx}>
                    {flightPlan.callsign}
                </Typography>
            </Grid>
            <Grid size={0.5}>
                <Typography align="center">CID</Typography>
                <TextField
                    value={flightPlan.cid}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={0.75}>
                <Typography align="center">BCN</Typography>
                <TextField
                    value={flightPlan.bcn}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={1}>
                <Typography align="center">TYP</Typography>
                <TextField
                    value={flightPlan.typ}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={0.5}>
                <Typography align="center">EQ</Typography>
                <TextField
                    value={flightPlan.eq}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={1}>
                <Typography align="center">DEP</Typography>
                <TextField
                    value={flightPlan.dep}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={1}>
                <Typography align="center">DEST</Typography>
                <TextField
                    value={flightPlan.dest}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={1}>
                <Typography align="center">SPD</Typography>
                <TextField
                    value={flightPlan.spd}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={1}>
                <Typography align="center">ALT</Typography>
                <TextField
                    value={flightPlan.alt}
                    sx={centeredFieldSx}
                />
            </Grid>
            <Grid size={0.75}>
                <Typography align="right">RTE</Typography>
            </Grid>
            <Grid size={7}>
                <TextField
                    fullWidth
                    multiline
                    value={flightPlan.rte}
                    sx={fieldSx}
                />
            </Grid>
            <Grid size={0.75}>
                <Typography align="right">RMK</Typography>
            </Grid>
            <Grid size={7}>
                <TextField
                    fullWidth
                    value={"FOR TRAINING USE ONLY"}
                    sx={fieldSx}
                />
            </Grid>
        </Grid>
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                mt: 2
            }}>
        <FormControl component="fieldset" variant="standard">
          <FormLabel
            sx={{
              color: "text.primary",
              "&.Mui-focused": { color: "text.primary" },
              "&.Mui-disabled": { color: "text.primary" },
              "&.Mui-error": { color: "text.primary" },
            }}
          >
            Potential Errors
          </FormLabel>
          <FormGroup>
            <FormControlLabel
              control={
                <Checkbox
                  checked={checkboxes.alt}
                  onChange={handleChange}
                  name="alt"
                />
              }
              label="Altitude"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checkboxes.eq}
                  onChange={handleChange}
                  name="eq"
                />
              }
              label="Equipment Suffix"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={checkboxes.rte}
                  onChange={handleChange}
                  name="rte"
                />
              }
              label="Route"
            />
          </FormGroup>
        </FormControl>

            <Box
                sx={{
                    display: "flex",
                    gap: 2,
                    mt: 2
                }}>
          <Button
            variant="contained"
            color="success"
            onClick={handleNoErrors}
            disabled={checkboxes.alt || checkboxes.eq || checkboxes.rte}
          >
            No Errors
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!checkboxes.alt && !checkboxes.eq && !checkboxes.rte}
          >
            Submit
          </Button>
        </Box>
      </Box>

      <Box sx={{ width: "100%", mt: 3 }}>
        <Box
          sx={(theme) => ({
            position: "relative",
            height: 20,
            borderRadius: 5,
            overflow: "hidden",
            background: 'lightgray',
            ...theme.applyStyles('dark', {background: '#333',}),
          })}
        >
          <Box
            sx={(theme) => {
              const total = correct + incorrect;
              if (total === 0) return { background: "transparent" };

              const correctPct = (correct / total) * 100;
              const incorrectPct = (incorrect / total) * 100;

              return {
                height: "100%",
                width: "100%",
                background: `linear-gradient(
            to right,
            ${theme.palette.success.main} ${correctPct}%,
            #5c0c0c ${correctPct}% ${correctPct + incorrectPct}%,
            transparent ${correctPct + incorrectPct}%
          )`,
              };
            }}
          />
        </Box>

          <Box
              sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mt: 1
              }}>
          <Typography variant="body2" sx={{ color: "success.main" }}>
            Correct: {correct}
          </Typography>
          <Typography variant="body2" sx={{ color: "#9D2932" }}>
            Incorrect: {incorrect}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

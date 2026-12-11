'use client';
import {createTheme} from '@mui/material/styles';

const theme = createTheme({
    colorSchemes: {
        light: {
            palette: {
                mode: "light",
                primary: {
                    main: '#500E0E',
                    contrastText: '#EDEDF5',
                },
            },
        },
        dark: {
            palette: {
                mode: "dark",
                primary: {
                    main: '#500E0E',
                    contrastText: '#EDEDF5',
                },
            }
        },
    },
    // the markdown editors read data-color-mode from any parent, so the scheme goes on <html> as that attribute
    cssVariables: {
        colorSchemeSelector: "[data-color-mode='%s']",
    },
    typography: {
        fontFamily: 'var(--font-roboto)',
    },
});

export default theme;
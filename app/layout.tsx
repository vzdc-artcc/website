import {ReactNode, Suspense} from "react";
import type {Metadata} from "next";
import {AppRouterCacheProvider} from "@mui/material-nextjs/v14-appRouter";
import {Roboto} from 'next/font/google';
import {Box, CssBaseline, Stack, ThemeProvider} from "@mui/material";
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import './globals.css';
import 'react-toastify/dist/ReactToastify.css';
import theme from "@/theme/theme";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer/Footer";
import {ToastContainer} from "react-toastify";
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import BroadcastViewer from "@/components/BroadcastViewer/BroadcastViewer";
import {getSession, isSeniorStaff} from "@/lib/permissions";
import Onboarding from "@/components/Onboarding/Onboarding";
import StaffTasksAlert, {StaffTasksAlertSkeleton} from "@/components/Admin/StaffTasksAlert";
import LayoutContainerResolver from "@/components/Layout/LayoutContainerResolver";
import {AdminSidebarProvider} from "@/components/Admin/AdminSidebarContext";

export const metadata: Metadata = {
    title: "Virtual Washington ARTCC",
    description: "The Virtual Washington ARTCC is a community of pilots and air traffic controllers on VATSIM who come together to enjoy the art of flight simulation.",
};

const roboto = Roboto({
    weight: ['300', '400', '500', '700'],
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-roboto',
});

export default async function RootLayout({
  children,
}: Readonly<{
    children: ReactNode;
}>) {

    const session = await getSession();

  return (
      <html lang="en" suppressHydrationWarning>
      <body className={roboto.variable}>
      <InitColorSchemeScript attribute="[data-color-mode='%s']"/>
      <AppRouterCacheProvider>
        <ThemeProvider theme={theme}>
            <CssBaseline/>
            <div>
                {session?.user && !session.user.showWelcomeMessage &&
                    <Suspense fallback={null}>
                        <BroadcastViewer user={session.user}/>
                    </Suspense>}
                {session?.user && session.user.controllerStatus !== 'NONE' && session.user.showWelcomeMessage &&
                    <Onboarding user={session.user}/>}
                <AdminSidebarProvider>
                    <Stack direction="column" sx={{minHeight: '100dvh',}}>
                        <Navbar/>
                        <Box component="main" sx={{flex: 1,}}>
                            <LayoutContainerResolver>
                                {session?.user && isSeniorStaff(session.user) &&
                                    <Suspense fallback={<StaffTasksAlertSkeleton/>}>
                                        <StaffTasksAlert/>
                                    </Suspense>}
                                {children}
                            </LayoutContainerResolver>
                        </Box>
                        <Footer/>
                    </Stack>
                </AdminSidebarProvider>
                <ToastContainer theme="dark"/>
            </div>
        </ThemeProvider>
    </AppRouterCacheProvider>
    </body>
    </html>
  );
}

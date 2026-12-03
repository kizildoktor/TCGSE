import "@/styles/globals.scss";
import type { AppProps } from "next/app";
import { GameProvider } from "@/context/gameContext";
import { AuthProvider } from "@/context/authContext";
import Navbar from "@/comps/navbar";

export default function App ( {Component, pageProps}: AppProps ): React.ReactElement
{
    return (
        <AuthProvider>
            <GameProvider>
                <Navbar />
                <Component {...pageProps}/>
            </GameProvider>
        </AuthProvider>
    );
}


import "@/styles/globals.scss";
import type { AppProps } from "next/app";
import { GameProvider } from "@/context/gameContext";

export default function App ( {Component, pageProps}: AppProps ): React.ReactElement
{
    return (
        <GameProvider>
            <Component {...pageProps}/>
        </GameProvider>
    );
}


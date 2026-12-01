import { Html, Head, Main, NextScript } from "next/document";

export default function Document (): React.ReactElement
{
    return (
        <Html lang="en" data-scroll-behavior="smooth">
            <Head />
            <body>
                <Main />
                <NextScript />
            </body>
        </Html>
    )
}


import styles from "@/styles/index.module.scss";
import Link from "next/link";
import GameSwitcher from "@/comps/gameSwitcher";
import { useGameContext } from "@/context/gameContext";

export default function Home (): React.ReactElement
{
    const { selectedGame } = useGameContext ();

    return (
        <main id='landingPage' className={styles.landingPageContainer}>

            <div id="home" className={styles.homePage}>THIS IS THE HOME PAGE</div>

            <GameSwitcher />
            <p>Active Game: {selectedGame ?? 'None'}</p>
            <Link href='/search'>Go to Search</Link>

        </main>
    )
}



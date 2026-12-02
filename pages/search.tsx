import styles from "@/styles/search.module.scss"
import Link from "next/link";
import GameSwitcher from "@/comps/gameSwitcher";
import SelectGamePrompt from "@/comps/search/selectGamePrompt";
import MagicSearch from "@/comps/search/magicSearch";
import YugiohSearch from "@/comps/search/yugiohSearch";
import PokemonSearch from "@/comps/search/pokemonSearch";
import { useGameContext } from "@/context/gameContext";

export default function Search (): React.ReactElement
{
    const { selectedGame } = useGameContext ();

    //Decides which search interface to render based on the active global game.
    function renderActiveSearch (): React.ReactElement
    {
        if (selectedGame === null) return <SelectGamePrompt />;
        if (selectedGame === 'magic') return <MagicSearch />;
        if (selectedGame === 'pokemon') return <PokemonSearch />;
        return <YugiohSearch />;
    }

    return (
        <main id='searchPage' className={styles.searchPageContainer}>

            <div id='search' className={styles.searchPage}>THIS IS THE SEARCH PAGE</div>
            
            <GameSwitcher />

            {renderActiveSearch ()}

        </main>
    )
}

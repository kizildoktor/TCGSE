import styles from '@/styles/selectGamePrompt.module.scss';
import { useGameContext } from "@/context/gameContext";

//Empty state component rendered on /search when no game is currently selected.
export default function SelectGamePrompt(): React.ReactElement
{
    //Pulls the global game setter so the user can pick a game from this prompt.
    const { setSelectedGame } = useGameContext ();

    //Click handlers to switch directly into one of the three supported games.
    function handleSelectMagic (): void
    {
        setSelectedGame('magic');
    }

    function handleSelectPokemon (): void
    {
        setSelectedGame('pokemon');
    }

    function handleSelectYugioh (): void
    {
        setSelectedGame('yugioh');
    }

    return (
        <section aria-label='Select a Game' className={styles.prompt}>

            <h2>Select a Trading Card Game</h2>
            <p>Choose a game to start searching cards.</p>
        
            <div>
                <button type='button' onClick={handleSelectMagic}>
                    Magic: The Gathering
                </button>

                <button type='button' onClick={handleSelectPokemon}>
                    Pokemon
                </button>

                <button type='button' onClick={handleSelectYugioh}>
                    Yu-Gi-Oh!
                </button>
            </div>

        </section>
    )
}
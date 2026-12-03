import styles from '@/styles/gameSwitcher.module.scss';
import { useGameContext } from "@/context/gameContext";

//Reusable 4-state selector component that updates the active game across the webapp.
export default function GameSwitcher (): React.ReactElement
{
    //Pulls the current game and its setter from the global context in _app.tsx.
    const { selectedGame, setSelectedGame } = useGameContext ();

    //Click handlers for each of the four selectable game states.
    function handleSelectNone (): void 
    {
        setSelectedGame(null);
    }
    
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
        <section aria-label='Game Switcher' className={styles.switcher}>

            <button
                type='button'
                onClick={handleSelectNone}
                disabled={selectedGame === null}
            >
                None
            </button>

            <button
                type='button'
                onClick={handleSelectMagic}
                disabled={selectedGame === 'magic'}
            >
                Magic
            </button>

            <button
                type='button'
                onClick={handleSelectPokemon}
                disabled={selectedGame === 'pokemon'}
            >
                Pokemon
            </button>

            <button
                type='button'
                onClick={handleSelectYugioh}
                disabled={selectedGame === 'yugioh'}
            >
                Yu-Gi-Oh!
            </button>

        </section>
    )
}
import 
{
    createContext,
    Dispatch,
    ReactNode,
    SetStateAction,
    useContext,
    useState
} from 'react';

import 
{
    ActiveGame,
    BaseCard,
    GameSearchCache,
    MagicCard,
    PokemonCard,
    YugiohCard,
    SearchCacheMap,
    SelectedGame
} from '@/types/tcg';

//Props accepted by the GameProvider wrapper component.
interface GameProviderProps
{
    children: ReactNode;
}


//Blueprint of all global state and helper functions shared across the webapp.
export interface GameContextValue
{
    selectedGame: SelectedGame;
    setSelectedGame: Dispatch <SetStateAction <SelectedGame>>;
    searchCache: SearchCacheMap;
    updateGameCache <K extends ActiveGame> (game: K, data: Partial <SearchCacheMap[K]>): void;
    clearGameCache (game: ActiveGame) : void;
}

//Helper function that builds a fresh and empty cache slot for any game.
function createEmptyCache <TCard extends BaseCard> (): GameSearchCache <TCard>
{
    return {
        query: '',
        cards: [],
        currentPage: 1,
        totalCards: 0,
        apiPageLoaded: 0,
        hasMore: false
    };
}

//Default memory state for all three games before any search runs.
const initialSearchCache: SearchCacheMap =
{
    magic: createEmptyCache <MagicCard> (),
    pokemon: createEmptyCache <PokemonCard> (),
    yugioh: createEmptyCache <YugiohCard> ()
};

//Creates the empty context container (stays null until wrapped by GameProvider in _app.tsx)
const GameContext = createContext <GameContextValue | null> (null);

//Global provider component that wraps the webapp in _app.tsx so state survives naviation.
export function GameProvider ({children}: GameProviderProps): React.ReactElement
{
    //Tracks which game is currently selected across the app (defaults to null).
    const [selectedGame, setSelectedGame] = useState <SelectedGame> (null);

    //Stores the last query, translated cards and page info for all games in memory.
    const [searchCache, setSearchCache] = useState <SearchCacheMap> (initialSearchCache);

    //Merges new fields into one game's cache slot while leaing the other two untouched.
    function updateGameCache <K extends ActiveGame> (game: K, data: Partial <SearchCacheMap [K]>): void
    {
        //Named state updater function that receives the latest cache snapshot form React.
        function mergeGameCache (prev: SearchCacheMap): SearchCacheMap
        {
            return { ...prev, [game]: {...prev [game], ...data} }
        }
        
        setSearchCache(mergeGameCache);
    }
    
    //Resets one specific game's search cache back to its blank starting state.
    function clearGameCache (game: ActiveGame): void
    {
        if (game === 'magic') updateGameCache ('magic', createEmptyCache <MagicCard> ());
        if (game === 'pokemon') updateGameCache ('pokemon', createEmptyCache <PokemonCard> ());
        if (game === 'yugioh') updateGameCache ('yugioh', createEmptyCache <YugiohCard> ());
    }
    
    //Bundles all global state and helpers into one typed object for the provider.
    const contextValue: GameContextValue =
    {
        selectedGame,
        setSelectedGame,
        searchCache,
        updateGameCache,
        clearGameCache
    }

    return (<GameContext.Provider value = {contextValue}>{children}</GameContext.Provider>)
}

//Custom hook so components can safely read the global context without manual null checks.
export function useGameContext (): GameContextValue
{
    const context: GameContextValue | null = useContext (GameContext);

    //Throws a clear developer error if a component tries to use this outside GameProvider.
    if (!context) throw new Error ('useGameContext must be used inside a GameProvider!');

    return context;
}
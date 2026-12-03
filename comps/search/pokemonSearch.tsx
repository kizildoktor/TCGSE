import styles from '@/styles/gameSearch.module.scss';
import { ChangeEvent, SubmitEvent, useState } from "react";
import { useGameContext } from "@/context/gameContext";
import Pagination from '@/comps/pagination'; 
import PokemonCardItem from "./pokemonCardItem";
import 
{ 
    APIErrorResponse,
    GameSearchCache,
    PokemonCard,
    SearchAPIResponse
} from "@/types/tcg";

//Number of cards displayed per UI page in the browser.
const CARDS_PER_PAGE: number = 16;

//Calls the backend route and returns the typed card batch or throws an error.
async function fetchPokemonSearchPage
(
    query: string,
    apiPage: number
): Promise <SearchAPIResponse <PokemonCard>>
{
    const encodedQuery: string = encodeURIComponent(query);
    const requestURL: string = `/api/search/pokemon?q=${encodedQuery}&page=${apiPage}`;

    let response: Response;
    let payload: SearchAPIResponse <PokemonCard> | APIErrorResponse;

    response = await fetch (requestURL);
    payload = await response.json ();

    //Type guard: if the response failed or contained an error key throw the message.
    if (!response.ok || 'error' in payload)
    {
        if ('error' in payload) throw new Error (payload.error);
        throw new Error('Failed to fetch Pokemon card!');
    }

    return payload;
}

//Slices out just the 16 cards belonging to the active UI page.
function sliceCardsForPage 
(
    cards: PokemonCard [], 
    currentPage: number, 
    perPage: number
): PokemonCard []
{
    const startIndex: number = (currentPage - 1) * perPage;
    const endIndex: number = startIndex + perPage;

    return cards.slice (startIndex, endIndex);
}

//Checks whether jumping to targetPage requires fetching the next batch from Pokemon TCG API.
function needsMoreCardsFromAPI
(
    loadedCount: number,
    targetPage: number,
    perPage: number,
    hasMore: boolean
): boolean
{
    if (!hasMore) return false;
    const requiredCards: number = targetPage * perPage;

    return loadedCount < requiredCards;
}

//Main Pokemon search interface backed by GameContext memory cache.
export default function PokemonSearch (): React.ReactElement
{
    //Pull the global cache and update helpers from GameContext.
    const { searchCache, updateGameCache, clearGameCache } = useGameContext ();
    const pokemonCache: GameSearchCache <PokemonCard> = searchCache.pokemon;

    //Initialize the text box from global cache so the users query persists.
    const [ inputQuery, setInputQuery ] = useState <string> (pokemonCache.query);
    const [ isLoading, setIsLoading ] = useState <boolean> (false);
    const [ errorMessage, setErrorMessage ] = useState <string | null> (null);

    //Keeps the search input controlled as the user types. 
    function handleInputChange (event: ChangeEvent <HTMLInputElement>): void
    {
        setInputQuery (event.target.value);
    }

    //Runs a fresh search (API Page 1) when the user submits the form.
    async function handleSearchSubmit (event: SubmitEvent <HTMLFormElement>): Promise <void>
    {
        //Stop the browser from doing a full page reload on form submit.
        event.preventDefault();

        const trimmedQuery: string = inputQuery.trim();

        if (trimmedQuery === '')
        {
            setErrorMessage('Enter a card name or Pokemon TCG API query to search.');
            return;
        }

        setIsLoading(true);
        setErrorMessage(null);

        let result: SearchAPIResponse <PokemonCard>;

        try
        {
            result = await fetchPokemonSearchPage(trimmedQuery, 1);

            //Save the fresh batch into global memory and reset to UI Page 1.
            updateGameCache
            (
                'pokemon',
                {
                    query: trimmedQuery,
                    cards: result.cards,
                    currentPage: 1,
                    totalCards: result.totalCards,
                    apiPageLoaded: result.apiPage,
                    hasMore: result.hasMore
                }
            );
        }
        catch (error: unknown)
        {
            setErrorMessage('Unexpected error while searching Pokemon cards.');
            if (error instanceof Error) setErrorMessage(error.message);
        }
        finally
        {
            setIsLoading(false);
        }
    }

    //Clears the input box, any error message and Pokemons global cache slot.
    function handleClearClick (): void
    {
        setInputQuery ('');
        setErrorMessage (null);
        clearGameCache ('pokemon');
    }

    //Switches UI pages from memory or fetches the next Pokemon TCG API batch when needed.
    async function handlePageChange (targetPage: number): Promise <void>
    {
        let shouldFetchNextBatch: boolean;
        shouldFetchNextBatch = needsMoreCardsFromAPI
        (
            pokemonCache.cards.length,
            targetPage,
            CARDS_PER_PAGE,
            pokemonCache.hasMore
        );

        //If there are already enough cards cached in memory just flip the UI page.
        if (!shouldFetchNextBatch)
        {
            updateGameCache('pokemon', { currentPage: targetPage });
            return;
        }

        //Otherwise fetch the next API page from the backend and append it to memory.
        setIsLoading(true);
        setErrorMessage(null);

        const nextAPIPage: number = pokemonCache.apiPageLoaded + 1;
        let result: SearchAPIResponse <PokemonCard>;

        try 
        {
            result = await fetchPokemonSearchPage (pokemonCache.query, nextAPIPage);
            
            updateGameCache
            (
                'pokemon',
                {
                    cards: [...pokemonCache.cards, ...result.cards],
                    currentPage: targetPage,
                    totalCards: result.totalCards,
                    apiPageLoaded: result.apiPage,
                    hasMore: result.hasMore
                }
            );
        }
        catch (error: unknown)
        {
            setErrorMessage ('Unexpected error while loading the next page.');
            if (error instanceof Error) setErrorMessage (error.message);
        }
        finally
        {
            setIsLoading(false);
        }
    }

    //Mapper function passed into visibleCards.map () to render each card tile.
    function renderPokemonCard (card: PokemonCard): React.ReactElement
    {
        return <PokemonCardItem key={card.id} card={card}/>
    }

    //Slice out the current UI pages 16 cards from the cached array.
    let visibleCards: PokemonCard [];
    visibleCards = sliceCardsForPage(pokemonCache.cards, pokemonCache.currentPage, CARDS_PER_PAGE);

    return (
        <section aria-label='Pokemon Card Search' className={styles.searchSection}>

            <h2>Pokemon</h2>

            <form onSubmit={handleSearchSubmit}>
                <input
                    type='text'
                    value={inputQuery}
                    onChange={handleInputChange}
                    placeholder='Search Pokemon cards (e.g., dragon, sliver, c:red)...'
                    disabled={isLoading}
                />

                <button 
                    type='submit' 
                    disabled={isLoading}
                >
                    {isLoading ? 'Searching...' : 'Search'}
                </button>

                <button 
                    type='button' 
                    onClick={handleClearClick} 
                    disabled={isLoading}
                >
                    Clear
                </button>
            </form>

            {errorMessage && <p role='alert'>{errorMessage}</p>}

            {
                !isLoading && pokemonCache.apiPageLoaded > 0 && pokemonCache.totalCards === 0 &&
                (
                    <p>No Pokemon cards found for &quot;{pokemonCache.query}&quot;.</p>
                )
            }

            {
                visibleCards.length > 0 &&
                (
                    <p>
                        Showing {visibleCards.length} of {pokemonCache.totalCards} cards
                        (loaded in memory: {pokemonCache.cards.length}).
                    </p>
                )
            }

            {
                visibleCards.length > 0 &&
                (
                    <div>
                        {visibleCards.map (renderPokemonCard)}
                    </div>
                )
            }

            <Pagination
                currentPage={pokemonCache.currentPage}
                totalItems={pokemonCache.totalCards}
                loadedItems={pokemonCache.cards.length}
                itemsPerPage={CARDS_PER_PAGE}
                hasMore={pokemonCache.hasMore}
                isLoading={isLoading}
                onPageChange={handlePageChange}
            />

        </section>
    )
}
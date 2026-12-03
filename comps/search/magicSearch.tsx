import styles from '@/styles/gameSearch.module.scss';
import { ChangeEvent, SubmitEvent, useState } from "react";
import { useGameContext } from "@/context/gameContext";
import Pagination from '@/comps/pagination'; 
import MagicCardItem from "./magicCardItem";
import 
{ 
    APIErrorResponse,
    GameSearchCache,
    MagicCard,
    SearchAPIResponse
} from "@/types/tcg";

//Number of cards displayed per UI page in the browser.
const CARDS_PER_PAGE: number = 16;

//Calls the backend route and returns the typed card batch or throws an error.
async function fetchMagicSearchPage
(
    query: string,
    apiPage: number
): Promise <SearchAPIResponse <MagicCard>>
{
    const encodedQuery: string = encodeURIComponent(query);
    const requestURL: string = `/api/search/magic?q=${encodedQuery}&page=${apiPage}`;

    let response: Response;
    let payload: SearchAPIResponse <MagicCard> | APIErrorResponse;

    response = await fetch (requestURL);
    payload = await response.json ();

    //Type guard: if the response failed or contained an error key throw the message.
    if (!response.ok || 'error' in payload)
    {
        if ('error' in payload) throw new Error (payload.error);
        throw new Error('Failed to fetch Magic card!');
    }

    return payload;
}

//Slices out just the 16 cards belonging to the active UI page.
function sliceCardsForPage 
(
    cards: MagicCard [], 
    currentPage: number, 
    perPage: number
): MagicCard []
{
    const startIndex: number = (currentPage - 1) * perPage;
    const endIndex: number = startIndex + perPage;

    return cards.slice (startIndex, endIndex);
}

//Checks whether jumping to targetPage requires fetching the next batch from Scryfall.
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

//Main Magic search interface backed by GameContext memory cache.
export default function MagicSearch (): React.ReactElement
{
    //Pull the global cache and update helpers from GameContext.
    const { searchCache, updateGameCache, clearGameCache } = useGameContext ();
    const magicCache: GameSearchCache <MagicCard> = searchCache.magic;

    //Initialize the text box from global cache so the users query persists.
    const [ inputQuery, setInputQuery ] = useState <string> (magicCache.query);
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
            setErrorMessage('Enter a card name or Scryfall query to search.');
            return;
        }

        setIsLoading(true);
        setErrorMessage(null);

        let result: SearchAPIResponse <MagicCard>;

        try
        {
            result = await fetchMagicSearchPage(trimmedQuery, 1);

            //Save the fresh batch into global memory and reset to UI Page 1.
            updateGameCache
            (
                'magic',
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
            setErrorMessage('Unexpected error while searching Magic cards.');
            if (error instanceof Error) setErrorMessage(error.message);
        }
        finally
        {
            setIsLoading(false);
        }
    }

    //Clears the input box, any error message and Magics global cache slot.
    function handleClearClick (): void
    {
        setInputQuery ('');
        setErrorMessage (null);
        clearGameCache ('magic');
    }

    //Switches UI pages from memory or fetches the next Scryfall batch when needed.
    async function handlePageChange (targetPage: number): Promise <void>
    {
        let shouldFetchNextBatch: boolean;
        shouldFetchNextBatch = needsMoreCardsFromAPI
        (
            magicCache.cards.length,
            targetPage,
            CARDS_PER_PAGE,
            magicCache.hasMore
        );

        //If there are already enough cards cached in memory just flip the UI page.
        if (!shouldFetchNextBatch)
        {
            updateGameCache('magic', { currentPage: targetPage });
            return;
        }

        //Otherwise fetch the next API page from the backend and append it to memory.
        setIsLoading(true);
        setErrorMessage(null);

        const nextAPIPage: number = magicCache.apiPageLoaded + 1;
        let result: SearchAPIResponse <MagicCard>;

        try 
        {
            result = await fetchMagicSearchPage (magicCache.query, nextAPIPage);
            
            updateGameCache
            (
                'magic',
                {
                    cards: [...magicCache.cards, ...result.cards],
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
    function renderMagicCard (card: MagicCard): React.ReactElement
    {
        return <MagicCardItem key={card.id} card={card}/>
    }

    //Slice out the current UI pages 16 cards from the cached array.
    let visibleCards: MagicCard [];
    visibleCards = sliceCardsForPage(magicCache.cards, magicCache.currentPage, CARDS_PER_PAGE);

    return (
        <section aria-label='Magic Card Search' className={styles.searchSection}>

            <h2>Magic: The Gathering Search</h2>

            <form onSubmit={handleSearchSubmit}>
                <input
                    type='text'
                    value={inputQuery}
                    onChange={handleInputChange}
                    placeholder='Search Magic cards (e.g., dragon, sliver, c:red)...'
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
                !isLoading && magicCache.apiPageLoaded > 0 && magicCache.totalCards === 0 &&
                (
                    <p>No Magic cards found for &quot;{magicCache.query}&quot;.</p>
                )
            }

            {
                visibleCards.length > 0 &&
                (
                    <p>
                        Showing {visibleCards.length} of {magicCache.totalCards} cards
                        (loaded in memory: {magicCache.cards.length}).
                    </p>
                )
            }

            {
                visibleCards.length > 0 &&
                (
                    <div>
                        {visibleCards.map (renderMagicCard)}
                    </div>
                )
            }

            <Pagination
                currentPage={magicCache.currentPage}
                totalItems={magicCache.totalCards}
                loadedItems={magicCache.cards.length}
                itemsPerPage={CARDS_PER_PAGE}
                hasMore={magicCache.hasMore}
                isLoading={isLoading}
                onPageChange={handlePageChange}
            />

        </section>
    )
}
import styles from '@/styles/collection.module.scss';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthContext } from '@/context/authContext';
import { ActiveGame, CardListResponse, SavedCardItem } from '@/types/tcg';

type GameFilter = 'all' | ActiveGame;

//Formats internal game keys into display labels.
function formatGameLabel (game: ActiveGame): string
{
    if (game === 'magic') return 'Magic: The Gathering';
    if (game === 'pokemon') return 'Pokemon';
    return 'Yu-Gi-Oh!';
}

//User's persistent card binder backed by TCGSE_Collection.
export default function Collection (): React.ReactElement
{
    const { username, isAuthLoaded } = useAuthContext ();

    const [ items, setItems ] = useState <SavedCardItem []> ([]);
    const [ activeFilter, setActiveFilter ] = useState <GameFilter> ('all');
    const [ isLoading, setIsLoading ] = useState <boolean> (false);
    const [ busyCardId, setBusyCardId ] = useState <string | null> (null);
    const [ errorMessage, setErrorMessage ] = useState <string | null> (null);

    useEffect
    (
        function ()
        {
            if (!isAuthLoaded || !username)
            {
                setItems ([]);
                return;
            }

            async function loadCollection (): Promise <void>
            {
                setIsLoading (true);
                setErrorMessage (null);

                try
                {
                    const encodedUser: string = encodeURIComponent (username as string);
                    const response: Response = await fetch (`/api/collection?username=${encodedUser}`);
                    const data = await response.json ();

                    if (!response.ok)
                    {
                        setErrorMessage (data.error || 'Failed to load collection.');
                        return;
                    }

                    const payload = data as CardListResponse;
                    setItems (payload.items);
                }
                catch (error: unknown)
                {
                    console.error ('Load collection error:', error);
                    setErrorMessage ('Network error while loading your collection.');
                }
                finally
                {
                    setIsLoading (false);
                }
            }

            loadCollection ();
        },
        [ username, isAuthLoaded ]
    );

    //Updates a card's quantity in DynamoDB (removes the card if newQuantity <= 0).
    async function handleQuantityChange (cardId: string, newQuantity: number): Promise <void>
    {
        if (!username) return;

        setBusyCardId (cardId);
        setErrorMessage (null);

        try
        {
            const response: Response = await fetch
            (
                '/api/collection',
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    ({
                        username: username,
                        cardId: cardId,
                        quantity: newQuantity
                    })
                }
            );

            const data = await response.json ();

            if (!response.ok)
            {
                setErrorMessage (data.error || 'Failed to update quantity.');
                return;
            }

            if (newQuantity <= 0)
            {
                setItems
                (
                    function (prev: SavedCardItem []): SavedCardItem []
                    {
                        return prev.filter
                        (
                            function (item: SavedCardItem): boolean
                            {
                                return item.cardId !== cardId;
                            }
                        );
                    }
                );
            }
            else
            {
                setItems
                (
                    function (prev: SavedCardItem []): SavedCardItem []
                    {
                        return prev.map
                        (
                            function (item: SavedCardItem): SavedCardItem
                            {
                                if (item.cardId !== cardId) return item;
                                return { ...item, quantity: newQuantity };
                            }
                        );
                    }
                );
            }
        }
        catch (error: unknown)
        {
            console.error ('Update collection quantity error:', error);
            setErrorMessage ('Network error while updating quantity.');
        }
        finally
        {
            setBusyCardId (null);
        }
    }

    //Deletes a card completely from TCGSE_Collection.
    async function handleRemoveCard (cardId: string): Promise <void>
    {
        if (!username) return;

        setBusyCardId (cardId);
        setErrorMessage (null);

        try
        {
            const response: Response = await fetch
            (
                '/api/collection',
                {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    ({
                        username: username,
                        cardId: cardId
                    })
                }
            );

            const data = await response.json ();

            if (!response.ok)
            {
                setErrorMessage (data.error || 'Failed to remove card.');
                return;
            }

            setItems
            (
                function (prev: SavedCardItem []): SavedCardItem []
                {
                    return prev.filter
                    (
                        function (item: SavedCardItem): boolean
                        {
                            return item.cardId !== cardId;
                        }
                    );
                }
            );
        }
        catch (error: unknown)
        {
            console.error ('Remove collection card error:', error);
            setErrorMessage ('Network error while removing card.');
        }
        finally
        {
            setBusyCardId (null);
        }
    }

    if (!isAuthLoaded)
    {
        return <main className={styles.collectionPage}><p>Loading account...</p></main>;
    }

    if (!username)
    {
        return (
            <main className={styles.collectionPage}>
                <h1>My Collection</h1>
                <p>You need to log in to view and manage your card collection.</p>
                <Link href='/login'>Go to Login</Link>
            </main>
        );
    }

    const filteredItems: SavedCardItem [] = items.filter
    (
        function (item: SavedCardItem): boolean
        {
            if (activeFilter === 'all') return true;
            return item.game === activeFilter;
        }
    );

    let totalCardCount: number = 0;
    let totalEstimatedValue: number = 0;

    for (const item of filteredItems)
    {
        totalCardCount += item.quantity;
        totalEstimatedValue += item.price * item.quantity;
    }

    function renderCollectionItem (item: SavedCardItem): React.ReactElement
    {
        const isBusy: boolean = busyCardId === item.cardId;
        const lineValue: number = item.price * item.quantity;

        return (
            <article key={item.cardId}>
                <div>
                    {
                        item.imageUrl ?
                        (
                            <img src={item.imageUrl} alt={item.name} loading='lazy' />
                        ) :
                        (
                            <div>No Image Available</div>
                        )
                    }
                </div>

                <div>
                    <h3>{item.name}</h3>
                    <p>Game: {formatGameLabel (item.game)}</p>
                    <p>Est. Price: {item.price > 0 ? `$${item.price.toFixed (2)}` : 'N/A'}</p>
                    <p>Subtotal: ${lineValue.toFixed (2)}</p>

                    <div>
                        <button
                            type='button'
                            onClick={() => handleQuantityChange (item.cardId, item.quantity - 1)}
                            disabled={isBusy}
                        >
                            -
                        </button>

                        <span> Qty: {item.quantity} </span>

                        <button
                            type='button'
                            onClick={() => handleQuantityChange (item.cardId, item.quantity + 1)}
                            disabled={isBusy}
                        >
                            +
                        </button>

                        <button
                            type='button'
                            onClick={() => handleRemoveCard (item.cardId)}
                            disabled={isBusy}
                        >
                            Remove
                        </button>
                    </div>
                </div>
            </article>
        );
    }

    return (
        <main className={styles.collectionPage}>
            <h1>{username}&apos;s Collection</h1>

            <div>
                <button type='button' onClick={() => setActiveFilter ('all')} disabled={activeFilter === 'all'}>
                    All Games
                </button>
                <button type='button' onClick={() => setActiveFilter ('magic')} disabled={activeFilter === 'magic'}>
                    Magic
                </button>
                <button type='button' onClick={() => setActiveFilter ('pokemon')} disabled={activeFilter === 'pokemon'}>
                    Pokemon
                </button>
                <button type='button' onClick={() => setActiveFilter ('yugioh')} disabled={activeFilter === 'yugioh'}>
                    Yu-Gi-Oh!
                </button>
            </div>

            {errorMessage && <p role='alert'>{errorMessage}</p>}
            {isLoading && <p>Loading collection...</p>}

            {
                !isLoading && items.length === 0 &&
                (
                    <div>
                        <p>Your collection is empty.</p>
                        <Link href='/search'>Search cards to add some</Link>
                    </div>
                )
            }

            {
                !isLoading && items.length > 0 &&
                (
                    <>
                        <p>
                            Showing {filteredItems.length} unique cards ({totalCardCount} total) — Estimated Value: ${totalEstimatedValue.toFixed (2)}
                        </p>

                        {
                            filteredItems.length === 0 ?
                            (
                                <p>No cards saved for this game filter yet.</p>
                            ) :
                            (
                                <div>
                                    {filteredItems.map (renderCollectionItem)}
                                </div>
                            )
                        }
                    </>
                )
            }
        </main>
    );
}
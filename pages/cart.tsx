import styles from '@/styles/cart.module.scss';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthContext } from '@/context/authContext';
import { ActiveGame, CardListResponse, SavedCardItem } from '@/types/tcg';

interface CheckoutSummary
{
    itemCount: number;
    totalPaid: number;
}

//Formats internal game keys into display labels.
function formatGameLabel (game: ActiveGame): string
{
    if (game === 'magic') return 'Magic: The Gathering';
    if (game === 'pokemon') return 'Pokemon';
    return 'Yu-Gi-Oh!';
}

//Users persistent shopping cart.
export default function Cart (): React.ReactElement
{
    const { username, isAuthLoaded } = useAuthContext ();

    const [ items, setItems ] = useState <SavedCardItem []> ([]);
    const [ isLoading, setIsLoading ] = useState <boolean> (false);
    const [ busyCardId, setBusyCardId ] = useState <string | null> (null);
    const [ isCheckingOut, setIsCheckingOut ] = useState <boolean> (false);
    const [ checkoutSummary, setCheckoutSummary ] = useState <CheckoutSummary | null> (null);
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

            async function loadCart (): Promise <void>
            {
                setIsLoading (true);
                setErrorMessage (null);

                try
                {
                    const encodedUser: string = encodeURIComponent (username as string);
                    const response: Response = await fetch (`/api/cart?username=${encodedUser}`);
                    const data = await response.json ();

                    if (!response.ok)
                    {
                        setErrorMessage (data.error || 'Failed to load cart.');
                        return;
                    }

                    const payload = data as CardListResponse;
                    setItems (payload.items);
                }
                catch (error: unknown)
                {
                    console.error ('Load cart error:', error);
                    setErrorMessage ('Network error while loading your cart.');
                }
                finally
                {
                    setIsLoading (false);
                }
            }

            loadCart ();
        },
        [ username, isAuthLoaded ]
    );

    //Updates a cart items quantity or deletes it if newQuantity is less than or equal to zero.
    async function handleQuantityChange (cardId: string, newQuantity: number): Promise <void>
    {
        if (!username) return;

        setBusyCardId (cardId);
        setErrorMessage (null);

        try
        {
            const response: Response = await fetch
            (
                '/api/cart',
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    (
                        {
                            username: username,
                            cardId: cardId,
                            quantity: newQuantity
                        }
                    )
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
            console.error ('Update cart quantity error:', error);
            setErrorMessage ('Network error while updating quantity.');
        }
        finally
        {
            setBusyCardId (null);
        }
    }

    //Removes a single card from TCGSE_Cart.
    async function handleRemoveCard (cardId: string): Promise <void>
    {
        if (!username) return;

        setBusyCardId (cardId);
        setErrorMessage (null);

        try
        {
            const response: Response = await fetch
            (
                '/api/cart',
                {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    (
                        {
                            username: username,
                            cardId: cardId
                        }
                    )
                }
            );

            const data = await response.json ();

            if (!response.ok)
            {
                setErrorMessage (data.error || 'Failed to remove item.');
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
            console.error ('Remove cart item error:', error);
            setErrorMessage ('Network error while removing item.');
        }
        finally
        {
            setBusyCardId (null);
        }
    }

    //Clears all items in TCGSE_Cart; optionally records a mock checkout confirmation.
    async function clearCartOnServer (isCheckout: boolean, itemCount: number, totalPaid: number): Promise <void>
    {
        if (!username) return;

        setIsCheckingOut (true);
        setErrorMessage (null);

        try
        {
            const response: Response = await fetch
            (
                '/api/cart',
                {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    (
                        {
                            username: username,
                            clearAll: true
                        }
                    )
                }
            );

            const data = await response.json ();

            if (!response.ok)
            {
                setErrorMessage (data.error || 'Failed to clear cart.');
                return;
            }

            setItems ([]);

            if (isCheckout)
            {
                setCheckoutSummary ({ itemCount: itemCount, totalPaid: totalPaid });
            }
        }
        catch (error: unknown)
        {
            console.error ('Clear cart error:', error);
            setErrorMessage ('Network error while processing cart.');
        }
        finally
        {
            setIsCheckingOut (false);
        }
    }

    if (!isAuthLoaded)
    {
        return <main className={styles.cartPage}><p>Loading account...</p></main>;
    }

    if (!username)
    {
        return (
            <main className={styles.cartPage}>
                <h1>Shopping Cart</h1>
                <p>You need to log in to view your shopping cart.</p>
                <Link href='/login'>Go to Login</Link>
            </main>
        );
    }

    let totalItems: number = 0;
    let subtotal: number = 0;

    for (const item of items)
    {
        totalItems += item.quantity;
        subtotal += item.price * item.quantity;
    }

    function renderCartItem (item: SavedCardItem): React.ReactElement
    {
        const isBusy: boolean = busyCardId === item.cardId || isCheckingOut;
        const lineTotal: number = item.price * item.quantity;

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
                    <p>Unit Price: {item.price > 0 ? `$${item.price.toFixed (2)}` : 'N/A'}</p>
                    <p>Line Total: ${lineTotal.toFixed (2)}</p>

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
        <main className={styles.cartPage}>
            <h1>Shopping Cart</h1>

            {errorMessage && <p role='alert'>{errorMessage}</p>}

            {
                checkoutSummary &&
                (
                    <section role='status'>
                        <h2>Order Confirmed!</h2>
                        <p>
                            Demo checkout complete for {checkoutSummary.itemCount} card(s) totaling ${checkoutSummary.totalPaid.toFixed (2)}.
                        </p>
                        <Link href='/search'>Continue Searching</Link>
                    </section>
                )
            }

            {isLoading && <p>Loading cart...</p>}

            {
                !isLoading && items.length === 0 && !checkoutSummary &&
                (
                    <div>
                        <p>Your cart is empty.</p>
                        <Link href='/search'>Search cards to add to your cart</Link>
                    </div>
                )
            }

            {
                !isLoading && items.length > 0 &&
                (
                    <>
                        <div>
                            {items.map (renderCartItem)}
                        </div>

                        <section>
                            <h2>Order Summary</h2>
                            <p>Total Cards: {totalItems}</p>
                            <p>Subtotal: ${subtotal.toFixed (2)}</p>

                            <button
                                type='button'
                                onClick={() => clearCartOnServer (true, totalItems, subtotal)}
                                disabled={isCheckingOut}
                            >
                                {isCheckingOut ? 'Processing...' : 'Checkout'}
                            </button>

                            <button
                                type='button'
                                onClick={() => clearCartOnServer (false, totalItems, subtotal)}
                                disabled={isCheckingOut}
                            >
                                Clear Cart
                            </button>
                        </section>
                    </>
                )
            }
        </main>
    );
}
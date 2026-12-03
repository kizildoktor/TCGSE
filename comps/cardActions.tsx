import styles from '@/styles/cardActions.module.scss';
import React, { useState } from 'react';
import Link from 'next/link';
import { useAuthContext } from '@/context/authContext';
import { TCGCard } from '@/types/tcg';

interface CardActionsProps
{
    card: TCGCard;
}

//Pulls the best available numeric market price from any Magic, Pokemon or Yu-Gi-Oh! card.
function extractPrimaryPrice (card: TCGCard): number
{
    let rawPrice: string | null = null;

    if (card.game === 'magic')
    {
        rawPrice = card.prices.usd ?? card.prices.usdFoil ?? card.prices.usdEtched;
    }
    else if (card.game === 'pokemon')
    {
        rawPrice =
            card.prices.normal ??
            card.prices.holofoil ??
            card.prices.reverseHolofoil ??
            card.prices.cardmarketTrend;
    }
    else
    {
        rawPrice =
            card.prices.tcgplayer ??
            card.prices.cardmarket ??
            card.prices.ebay ??
            card.prices.amazon;
    }

    if (!rawPrice) return 0;

    const parsed: number = parseFloat (rawPrice);
    return Number.isNaN (parsed) ? 0 : parsed;
}

//Add to collection and add to cart buttons mounted inside each card tile.
export default function CardActions ({ card }: CardActionsProps): React.ReactElement
{
    const { username } = useAuthContext ();
    const [ isSaving, setIsSaving ] = useState <boolean> (false);
    const [ statusMessage, setStatusMessage ] = useState <string | null> (null);

    async function saveToEndpoint (endpoint: string, label: string): Promise <void>
    {
        if (!username)
        {
            setStatusMessage ('Please log in to save cards.');
            return;
        }

        setIsSaving (true);
        setStatusMessage (null);

        try
        {
            const response: Response = await fetch
            (
                endpoint,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    (
                        {
                            username: username,
                            cardId: `${card.game}:${card.id}`,
                            game: card.game,
                            name: card.name,
                            imageUrl: card.imageUrl,
                            price: extractPrimaryPrice (card)
                        }
                    )
                }
            );

            const data = await response.json ();

            if (!response.ok)
            {
                setStatusMessage (data.error || `Failed to add to ${label}.`);
                return;
            }

            setStatusMessage (`Added to ${label}! (Qty: ${data.item.quantity})`);
        }
        catch (error: unknown)
        {
            console.error (`Save to ${label} error:`, error);
            setStatusMessage (`Network error adding to ${label}.`);
        }
        finally
        {
            setIsSaving (false);
        }
    }

    function handleAddToCollection (): void
    {
        saveToEndpoint ('/api/collection', 'Collection');
    }

    function handleAddToCart (): void
    {
        saveToEndpoint ('/api/cart', 'Cart');
    }

    return (
        <div className={styles.actions}>
            <div>
                <button
                    type='button'
                    onClick={handleAddToCollection}
                    disabled={isSaving}
                >
                    + Collection
                </button>

                <button
                    type='button'
                    onClick={handleAddToCart}
                    disabled={isSaving}
                >
                    + Cart
                </button>
            </div>

            {
                statusMessage &&
                (
                    <p>
                        {statusMessage}
                        {!username && <> <Link href='/login'>Log in</Link></>}
                    </p>
                )
            }
        </div>
    );
}
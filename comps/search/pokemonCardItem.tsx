import styles from '@/styles/cardItem.module.scss';
import React from "react";
import { PokemonCard, PokemonLegalityStatus } from "@/types/tcg";
import CardActions from "../cardActions";

//Props accepted by the PokemonCardItem component.
interface PokemonCardItemProps
{
    card: PokemonCard;
}

//Formats a vendor price with its currency symbol or returns "N/A" if unavailable.
function formatPokemonPrice (price: string | null, currencySymbol: string): string
{
    if (price === null) return 'N/A';
    return `${currencySymbol}${price}`;
}

//Converts internal legality keys into legible labels.
function formatPokemonLegality (status: PokemonLegalityStatus): string
{
    if (status === 'legal') return 'Legal';
    if (status === 'banned') return 'Banned';
    return 'Not Legal';
}

//Renders a single Pokemon card tile with artwork, stats, vendor prices and format legalities.
export default function PokemonCardItem ({ card }: PokemonCardItemProps): React.ReactElement
{
    const subtypeLabel: string = card.subtypes.length > 0 ? ` - ${card.subtypes.join (', ')}` : '';
    const hasTypes: boolean = card.types.length > 0;

    return (
        <article className={styles.cardItem}>
            <div>
                {
                    card.imageUrl ?
                    (
                        <img
                            src={card.imageUrl}
                            alt={card.name}
                            loading="lazy"
                        />
                    ) :
                    (
                        <div>No Image Available</div>
                    )
                }
            </div>
            
            <div>
                <h3>{card.name}</h3>
                <p>{card.supertype}{subtypeLabel}</p>
                <p>Set: {card.setName}</p>

                {
                    card.rarity !== null &&
                    (
                        <p>Rarity: {card.rarity}</p>
                    )
                }

                {
                    card.hp !== null &&
                    (
                        <p>HP: {card.hp}</p>
                    )
                }

                {
                    hasTypes &&
                    (
                        <p>Types: {card.types.join (', ')}</p>
                    )
                }

                <div>
                    <h4>Market Prices</h4>
                    <ul>
                        <li>TCGplayer (Normal): {formatPokemonPrice (card.prices.normal, '$')}</li>
                        <li>TCGplayer (Holofoil): {formatPokemonPrice (card.prices.holofoil, '$')}</li>
                        <li>TCGplayer (Reverse Holo): {formatPokemonPrice (card.prices.reverseHolofoil, '$')}</li>
                        <li>Cardmarket (Trend): {formatPokemonPrice (card.prices.cardmarketTrend, '$')}</li>
                    </ul>
                </div>

                <div>
                    <h4>Format Legalities</h4>
                    <ul>
                        <li>Standard: {formatPokemonLegality (card.legalities.standard)}</li>
                        <li>Expanded: {formatPokemonLegality (card.legalities.expanded)}</li>
                        <li>Unlimited: {formatPokemonLegality (card.legalities.unlimited)}</li>
                    </ul>
                </div>
            </div>

            <CardActions card={card} />

        </article>
    )
}
import styles from '@/styles/cardItem.module.scss';
import React from "react";
import { YugiohCard, YugiohLegalityStatus } from "@/types/tcg";
import CardActions from "../cardActions";

//Props accepted by the YugiohCardItem component.
interface YugiohCardItemProps
{
    card: YugiohCard;
}

//Formats a vendor price with its currency symbol or returns "N/A" if unavailable.
function formatYugiohPrice (price: string | null, currencySymbol: string): string
{
    if (price ===null) return 'N/A';
    return `${currencySymbol}${price}`;
}

//Converts internal snake_case legality keys into readable labels.
function formatYugiohLegality (status: YugiohLegalityStatus): string
{
    if (status === 'semi_limited') return 'Semi-Limited';
    if (status === 'limited') return 'Limited';
    if (status === 'forbidden') return 'Forbidden';
    return 'Unlimited';
}

//Renders a single Yu-Gi-Oh! card title with artwork, stats, vendor prices and banlist legalities.
export default function YugiohCardItem ({ card }: YugiohCardItemProps): React.ReactElement
{
    const hasCombatStats: boolean = card.atk !== null || card.def !== null;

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
                <p>{card.cardType} - {card.race}</p>

                {
                    card.attribute !== null &&
                    (
                        <p>Attribute: {card.attribute}</p>
                    )
                }

                {
                    card.level !== null &&
                    (
                        <p>Level / Rank: {card.level}</p>
                    )
                }

                {
                    hasCombatStats &&
                    (
                        <p>ATK: {card.atk !== null ? card.atk : '?'} / DEF: {card.def !== null ? card.def : '?'}</p>
                    )
                }

                <p>{card.description}</p>

                <div>
                    <h4>Market Prices</h4>
                    <ul>
                        <li>TCGPlayer: {formatYugiohPrice (card.prices.tcgplayer, '$')}</li>
                        <li>Cardmarket: {formatYugiohPrice (card.prices.cardmarket, '€')}</li>
                        <li>eBay: {formatYugiohPrice (card.prices.ebay, '$')}</li>
                        <li>Amazon: {formatYugiohPrice (card.prices.amazon, '$')}</li>
                        <li>CoolStuffInc: {formatYugiohPrice (card.prices.coolstuffinc, '$')}</li>
                    </ul>
                </div>

                <div>
                    <h4>Banlist Legalities</h4>
                    <ul>
                        <li>TCG: {formatYugiohLegality (card.legalities.tcg)}</li>
                        <li>OCG: {formatYugiohLegality (card.legalities.ocg)}</li>
                        <li>GOAT: {formatYugiohLegality (card.legalities.goat)}</li>
                    </ul>
                </div>
            </div>

            <CardActions card={card} />

        </article>
    )
}
import styles from '@/styles/cardItem.module.scss';
import { MagicCard, MagicLegalityStatus } from "@/types/tcg";
import CardActions from "../cardActions";

interface MagicCardItemProps
{
    card: MagicCard;
}

//Formats a currency string weith its symbol, or falls back to N/A when null.
function formatPrice (value: string | null, symbol: string): string
{
    if (!value) return 'N/A';
    return `${symbol}${value}`;
}

//Formats Scryfalls snake_case legality value into readable display text.
function formatLegality (status: MagicLegalityStatus): string
{
    if (status === 'not_legal') return 'Not Legal';
    if (status === 'legal') return 'Legal';
    if (status === 'restricted') return 'Restricted';
    return 'Banned';
}

//Renders one translated MagicCard with artwork, metadata, prices and format legalities.
export default function MagicCardItem ({ card }: MagicCardItemProps): React.ReactElement
{
    const { prices, legalities } = card;

    return (
        <article className={styles.cardItem}>
            {
                card.imageUrl ? 
                (
                    <img src={card.imageUrl} alt={card.name} loading='lazy' />
                ) : 
                (
                    <div>No Image Available</div>
                )
            }

            <h3>{card.name}</h3>
            {card.manaCost && <p>Mana Cost: {card.manaCost}</p>}
            <p>{card.typeLine}</p>
            <p>{card.setName} ({card.rarity})</p>
            {card.oracleText && <p>{card.oracleText}</p>}

            <div>
                <h4>Market Prices</h4>
                <ul>
                    <li>USD: {formatPrice (prices.usd, '$')}</li>
                    <li>USD Foil: {formatPrice (prices.usdFoil, '$')}</li>
                    <li>USD Etched: {formatPrice (prices.usdEtched, '$')}</li>
                    <li>EUR: {formatPrice (prices.eur, '€')}</li>
                    <li>EUR Foil: {formatPrice (prices.eurFoil, '€')}</li>
                </ul>
            </div>

            <div>
                <h4>Legalities</h4>
                <ul>
                    <li>Standard: {formatLegality (legalities.standard)}</li>
                    <li>Pioneer: {formatLegality (legalities.pioneer)}</li>
                    <li>Modern: {formatLegality (legalities.modern)}</li>
                    <li>Legacy: {formatLegality (legalities.legacy)}</li>
                    <li>Vintage: {formatLegality (legalities.vintage)}</li>
                    <li>Commander: {formatLegality (legalities.commander)}</li>
                    <li>Pauper: {formatLegality (legalities.pauper)}</li>
                    <li>Brawl: {formatLegality (legalities.brawl)}</li>
                    <li>Historic: {formatLegality (legalities.historic)}</li>
                    <li>Timeless: {formatLegality (legalities.timeless)}</li>
                </ul>
            </div>

            <CardActions card={card} />

        </article>
    )
}
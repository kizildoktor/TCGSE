//Three playable games as well as null when nothing is selected.
export type ActiveGame = 'magic' | 'pokemon' | 'yugioh';
export type SelectedGame = ActiveGame | null;

//Union type representing any translated card in the webapp. 
export type TCGCard = MagicCard | PokemonCard | YugiohCard;

//Fields every card shares regardless of game.
export interface BaseCard
{
    id: string;
    name: string;
    imageUrl: string;
}

//The four possible legality statuses Scryfall assigns to any format.
export type MagicLegalityStatus = 'legal' | 'not_legal' | 'restricted' | 'banned';

//Daily market price estimates from Scryfall (formatted as currency strings like "12.50").
export interface MagicPrices
{
    usd: string | null;
    usdFoil: string | null;
    usdEtched: string | null;
    eur: string | null;
    eurFoil: string | null;
}

//Format legalities for the main playable Magic format.
export interface MagicLegalities
{
    standard: MagicLegalityStatus;
    pioneer: MagicLegalityStatus;
    modern: MagicLegalityStatus;
    legacy: MagicLegalityStatus;
    vintage: MagicLegalityStatus;
    commander: MagicLegalityStatus;
    pauper: MagicLegalityStatus;
    brawl: MagicLegalityStatus;
    historic: MagicLegalityStatus;
    timeless: MagicLegalityStatus;
}


//Translated card structure returned by /api/search/magic.
export interface MagicCard extends BaseCard
{
    game: 'magic';
    manaCost: string | null;
    typeLine: string;
    oracleText: string | null;
    setName: string;
    rarity: string;
    prices: MagicPrices;
    legalities: MagicLegalities;
}

//Format legality states for Pokemon TCG formats.
export type PokemonLegalityStatus = 'legal' | 'banned' | 'not_legal';

//Normalized market prices from TCGplayer (USD) and Cardmarket (EUR), formatted to 2 decimals or null.
export interface PokemonPrices
{
    normal: string | null;
    holofoil: string | null;
    reverseHolofoil: string | null;
    cardmarketTrend: string | null;
}

//Format legalities tracked by the Pokemon TCG API.
export interface PokemonLegalities
{
    standard: PokemonLegalityStatus;
    expanded: PokemonLegalityStatus;
    unlimited: PokemonLegalityStatus;
}

//Translated card structure returned by /api/search/pokemon.
export interface PokemonCard extends BaseCard
{
    game: 'pokemon';
    supertype: string;
    subtypes: string [];
    hp: string | null;
    types: string [];
    setName: string;
    rarity: string | null;
    prices: PokemonPrices;
    legalities: PokemonLegalities;
}

//The four possible banlist statuses for a yugioh card in any format.
export type YugiohLegalityStatus = 'unlimited' | 'semi_limited' | 'limited' | 'forbidden';

//Vendor market price estimates from YGOPRODeck (currency strings like "4.25" or null).
export interface YugiohPrices
{
    tcgplayer: string | null;
    cardmarket: string | null;
    ebay: string | null;
    amazon: string | null;
    coolstuffinc: string | null;
}

//Banlist legalities across the three main yugioh formats tracked by YGOPRODeck.
export interface YugiohLegalities
{
    tcg: YugiohLegalityStatus;
    ocg: YugiohLegalityStatus;
    goat: YugiohLegalityStatus;
}

//Translated card structure returned by /api/search/yugioh.
export interface YugiohCard extends BaseCard
{
    game: 'yugioh';
    cardType: string;
    race: string;
    attribute: string | null;
    level: number | null;
    atk: number | null;
    def: number | null;
    description: string;
    prices: YugiohPrices;
    legalities: YugiohLegalities;
}

//In memory search state stored per game in _app.tsx.
export interface GameSearchCache <TCard extends BaseCard>
{
    query: string;
    cards: TCard [];
    currentPage: number;
    totalCards: number;
    apiPageLoaded: number;
    hasMore: boolean;
}

//Dictionary holding one independent cache slot per game.
export interface SearchCacheMap
{
    magic: GameSearchCache <MagicCard>;
    pokemon: GameSearchCache <PokemonCard>;
    yugioh: GameSearchCache <YugiohCard>;
}

//Standard response shape sent from backend search routes to frontend. 
export interface SearchAPIResponse <TCard extends BaseCard>
{
    cards: TCard [];
    totalCards: number;
    hasMore: boolean;
    apiPage: number;
}

//Standard error shape returned when an API call fails.
export interface APIErrorResponse
{
    error: string;
}

//Card snapshot stored in TCGSE_Collection and TCGSE_Cart.
export interface SavedCardItem
{
    username: string;
    cardId: string;
    game: ActiveGame;
    name: string;
    imageUrl: string;
    price: number;
    quantity: number;
    addedAt: string;
}

//Response returned by GET /api/collection and GET /api/cart.
export interface CardListResponse
{
    items: SavedCardItem [];
}
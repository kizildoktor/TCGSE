import type { NextApiRequest, NextApiResponse } from "next";
import 
{ 
    APIErrorResponse,
    SearchAPIResponse,
    YugiohCard,
    YugiohLegalities,
    YugiohLegalityStatus,
    YugiohPrices
} from "@/types/tcg";

//Fetch 160 cards per API call (these will be 10 clean UI pages of 16 cards each)
const YGO_API_BATCH_SIZE: number = 160;

//Raw YGOPRODeck sub-shape for card artwork URLs.
interface YGOPRODeckCardImage
{
    image_url?: string;
    image_url_small?: string;
}

//Raw YGOPRODeck sub shape for vendor pricing.
interface YGOPRODeckPrice
{
    tcgplayer_price?: string;
    cardmarket_price?: string;
    ebay_price?: string;
    amazon_price?: string;
    coolstuffinc_price?: string;
}

//Raw YGOPRODeck sub shape for format banlist statuses.
interface YGOPRODeckBanlistInfo
{
    ban_tcg?: string;
    ban_ocg?: string;
    ban_goat?: string;
}

//Raw YGOPRODeck card object (only typing the fields for the translation layer)
interface YGOPRODeckCard
{
    id: number;
    name: string;
    type: string;
    desc: string;
    race: string;
    attribute?: string;
    level?: number;
    atk?: number;
    def?: number;
    card_images?: YGOPRODeckCardImage [];
    card_prices?: YGOPRODeckPrice [];
    banlist_info?: YGOPRODeckBanlistInfo;
}

//Pagination metadata returned by YGOPRODeck when num and offset are supplied.
interface YGOPRODeckMeta
{
    current_rows: number;
    total_rows: number;
    rows_remaining: number;
    total_pages: number;
    pages_remaining: number;
}

//Outer envelope returned by YGOPRODecks /cardinfo.php endpoint.
interface YGOPRODeckListResponse
{
    data: YGOPRODeckCard [];
    meta?: YGOPRODeckMeta;
}

//Sends the HTTP GET request to YGOPRODeck v7.
async function fetchFromYGOPRODeck (url: string): Promise <Response>
{
    const requestOptions: RequestInit =
    {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
    };

    return await fetch (url, requestOptions);
}

//Reads and parses the raw HTTP response body into the typed YGOPRODeck shape.
async function parseYGOPRODeckJSON (response: Response): Promise <YGOPRODeckListResponse>
{
    return await response.json();
}

//Converts missing or "0.00" vendor prices into null so the UI shows "N/A".
function normalizeYugiohPrice (rawPrice?: string): string | null
{
    if (!rawPrice || rawPrice === '0.00') return null;
    return rawPrice;
}

//Normalize YGOPRODecks banlist strings into the strict YugiohLegalityStatus union.
function normalizeYugohLegality (rawStatus?: string): YugiohLegalityStatus
{
    if (!rawStatus) return 'unlimited';

    const normalized: string = rawStatus.toLowerCase ();
    
    if (normalized === 'banned' || normalized === 'forbidden') return 'forbidden';
    if (normalized === 'limited') return 'limited';
    if (normalized === 'semi_limited') return 'semi_limited';

    return 'unlimited'
}

//Translates YGOPRODecks card_prices array (always grabs index 0) into YugiohPrices.
function translateYugiohPrices (rawPrices?: YGOPRODeckPrice []): YugiohPrices
{
    const firstPrice: YGOPRODeckPrice | undefined = rawPrices?.[0];

    return {
        tcgplayer: normalizeYugiohPrice (firstPrice?.tcgplayer_price),
        cardmarket: normalizeYugiohPrice (firstPrice?.cardmarket_price),
        ebay: normalizeYugiohPrice (firstPrice?.ebay_price),
        amazon: normalizeYugiohPrice (firstPrice?.amazon_price),
        coolstuffinc: normalizeYugiohPrice (firstPrice?.coolstuffinc_price)
    };
}

//Translatees YGOPRODecks banlist_info object into YugiohLegalities.
function translateYugiohLegalities (rawBanlist?: YGOPRODeckBanlistInfo): YugiohLegalities
{
    return {
        tcg: normalizeYugohLegality (rawBanlist?.ban_tcg),
        ocg: normalizeYugohLegality (rawBanlist?.ban_tcg),
        goat: normalizeYugohLegality (rawBanlist?.ban_goat)

    };
}

//Translates a single raw YGOPRODeck card into the clean YugiohCard shape.
function translateYugiohCard (card: YGOPRODeckCard): YugiohCard
{
    const imageUrl: string = card.card_images?.[0]?.image_url || '';

    let prices: YugiohPrices;
    let legalities: YugiohLegalities;

    prices = translateYugiohPrices (card.card_prices);
    legalities = translateYugiohLegalities (card.banlist_info);

    return {
        id: String (card.id),
        name: card.name,
        imageUrl: imageUrl,
        game: 'yugioh',
        cardType: card.type,
        race: card.race,
        attribute: card.attribute ?? null,
        level: card.level ?? null,
        atk: card.atk ?? null,
        def: card.def ?? null,
        description: card.desc,
        prices: prices,
        legalities: legalities
    };
}

//Translates an entire batch of raw YGOPRODeck cards.
function translateYugiohCardList (cards: YGOPRODeckCard []): YugiohCard []
{
    return cards.map (translateYugiohCard);
}

//API route handler for GET /api/search/yugioh?q=...&page=...
export default async function handler
(
    req: NextApiRequest,
    res: NextApiResponse <SearchAPIResponse <YugiohCard> | APIErrorResponse>
): Promise <void>
{
    if (req.method !== 'GET')
    {
        res.status(405).json({ error: 'Method not allowed. Use GET!' });
        return;
    }

    const rawQuery: string | string [] | undefined = req.query.q;

    if (typeof rawQuery !== 'string' || rawQuery.trim() === '')
    {
        res.status(400).json({ error: 'Search query parameter "q" is required! '});
        return;
    }

    const rawPage: string | string [] | undefined = req.query.page;
    const parsedPage: number = typeof rawPage === 'string' ? parseInt (rawPage, 10) : 1;
    const apiPage: number = Number.isNaN (parsedPage) || parsedPage < 1 ? 1 : parsedPage;
    
    const cleanQuery: string = rawQuery.trim();
    const encodedQuery: string = encodeURIComponent (cleanQuery);
    const offset: number = (apiPage - 1) * YGO_API_BATCH_SIZE;
    const ygoURL: string = `https://db.ygoprodeck.com/api/v7/cardinfo.php?fname=${encodedQuery}&num=${YGO_API_BATCH_SIZE}&offset=${offset}`;
    
    let ygoRes: Response;
    let rawData: YGOPRODeckListResponse;
    let translatedCards: YugiohCard [];

    try 
    {
        ygoRes = await fetchFromYGOPRODeck (ygoURL);

        //YGOPRODeck returns HTTP 400 when a fuzzy search finds zero matching cards.
        if (ygoRes.status === 400)
        {
            const emptyResult: SearchAPIResponse <YugiohCard> = 
            {
                cards: [],
                totalCards: 0,
                hasMore: false,
                apiPage: apiPage
            };

            res.status(200).json(emptyResult);
            return;
        }

        if (!ygoRes.ok)
        {
            res.status(ygoRes.status).json({ error: 'Failed to fetch cards from YGOPRODeck!' });
            return;
        }

        rawData = await parseYGOPRODeckJSON (ygoRes);
        translatedCards = translateYugiohCardList (rawData.data);

        const totalCards: number = rawData.meta?.total_rows ?? translatedCards.length;
        const hasMore: boolean = (rawData.meta?.rows_remaining ?? 0) > 0;

        const successResult: SearchAPIResponse <YugiohCard> = 
        {
            cards: translatedCards,
            totalCards: totalCards,
            hasMore: hasMore,
            apiPage: apiPage
        };

        res.status(200).json(successResult);
    }
    catch (error: unknown)
    {
        console.error ('Yu-Gi-Oh! search API error: ', error);
        res.status(500).json({ error: 'Internal server error while seraching Yu-Gi-Oh! cards!' });
    }
}
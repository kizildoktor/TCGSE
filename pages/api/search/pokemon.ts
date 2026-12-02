import type { NextApiRequest, NextApiResponse } from "next";
import 
{ 
    APIErrorResponse,
    PokemonCard,
    PokemonLegalities,
    PokemonLegalityStatus,
    PokemonPrices,
    SearchAPIResponse
} from "@/types/tcg";

//Fetch 160 cards per API call (10 clean UI pages of 16 cards each).
const POKEMON_API_BATCH_SIZE: number = 160;

//Only request the fields that the translation layer uses so responses stay fast.
const POKEMON_SELECT_FIELDS: string = 'id,name,supertype,subtypes,hp,types,rarity,set,images,tcgplayer,cardmarket,legalities';

//Raw Pokemon TCG API sub shape for set info.
interface PokemonTCGSet
{
    id?: string;
    name?: string;
}

//Raw Pokemon TCG API sub shape for card artwork URLs.
interface PokemonTCGImages
{
    small?: string;
    large?: string;
}

//Raw TCGPlayer price tier (normal, holofoil, reverseHolofoil, etc.).
interface PokemonTCGPriceBucket
{
    low?: number | null;
    mid?: number | null;
    high?: number | null;
    market?: number | null;
}

//Raw TCGPlayer pricing container.
interface PokemonTCGTcgplayer
{
    prices?:
    {
        normal?: PokemonTCGPriceBucket;
        holofoil?: PokemonTCGPriceBucket;
        reverseHolofoil?: PokemonTCGPriceBucket;
        '1stEditionNormal'?: PokemonTCGPriceBucket;
        '1stEditionHolofoil'?: PokemonTCGPriceBucket;
        unlimitedHolofoil?: PokemonTCGPriceBucket;
    };
}

//Raw Cardmarket pricing container.
interface PokemonTCGCardmarket
{
    prices?:
    {
        averageSellPrice?: number | null;
        trendPrice?: number | null;
    }
}

//Raw format legalities container.
interface PokemonTCGLegalities
{
    standard?: string;
    expanded?: string;
    unlimited?: string;
}

//Raw Pokemon TCG API card object (only typing the fields that the translation layer uses).
interface PokemonTCGCard
{
    id: string;
    name: string;
    supertype?: string;
    subtypes?: string [];
    hp?: string;
    types?: string [];
    rarity?: string;
    set?: PokemonTCGSet;
    images?: PokemonTCGImages;
    tcgplayer?: PokemonTCGTcgplayer;
    cardmarket?: PokemonTCGCardmarket;
    legalities?: PokemonTCGLegalities;
}

//Outer envelope returned by GET /v2/cards.
interface PokemonTCGListResponse
{
    data: PokemonTCGCard [];
    page: number;
    pageSize: number;
    count: number;
    totalCount: number;
}

//Strips Lucene syntax characters from a single search word.
function stripLuceneCharacters (token: string): string
{
    return token.replace (/[+\-&|!(){}[\]^"~*?:\\/]/g, '');
}

//Checks whether a sanitized search word still has characters left.
function isNonEmptyToken (token: string): boolean
{
    return token.length > 0;
}

//Wraps a single word in a Lucene wildcard name clause.
function formatNamedClause (token: string): string
{
    return `name:${token}*`;
}

//Builds a safe Lucene name query for multi word searches (e.g. "charizard ex" -> "name:*charizard* name:*ex*").
function buildPokemonQuery (cleanQuery: string): string
{
    const rawTokens: string [] = cleanQuery.split (/\s+/);
    const sanitizedTokens: string [] = rawTokens.map (stripLuceneCharacters);
    const validTokens: string [] = sanitizedTokens.filter (isNonEmptyToken);
    
    if (validTokens.length === 0) return '';

    const queryClauses: string [] = validTokens.map (formatNamedClause);
    return queryClauses.join (' ');
}

//Sends the HTTP GET request to pokemontcg.io v2 (uses an optional API key if present is env).
async function fetchFromPokemonTCG (url: string): Promise <Response>
{
    const headers: Record <string, string> =
    {
        'Accept': 'application/json'
    };

    if (process.env.POKEMON_TCG_API_KEY)
    {
        headers['X-Api-Key'] = process.env.POKEMON_TCG_API_KEY;
    };

    const requestOptions: RequestInit =
    {
        method: 'GET',
        headers: headers
    };

    return await fetch (url, requestOptions);
}

//Read and parses the raw HTTP response body into the typed Pokemon TCG API shape.
async function parsePokemonTCGJSON (response: Response): Promise <PokemonTCGListResponse>
{
    return await response.json();
}

//Converts missing, zero or non numeric prices into null and formats valid numbers to 2 decimals.
function normalizedPokemonPrice (rawPrice?: number | null): string | null
{
    if (typeof rawPrice !== 'number' || Number.isNaN (rawPrice) || rawPrice <= 0)
    {
        return null;
    }

    return rawPrice.toFixed (2);
}

//Normalizes Pokemon TCG API legality strings ("Legal", "Banned", undefined) into the strict union.
function normalizePokemonLegality (rawStatus?: string): PokemonLegalityStatus
{
    if (!rawStatus) return 'not_legal';

    const normalized: string = rawStatus.toLowerCase ();

    if (normalized === 'legal') return 'legal';
    if (normalized === 'banned') return 'banned';

    return 'not_legal'
}

//Translates TCGPlayer and Cardmarket price objects into PokemonPrices.
function translatePokemonPrices
(
    rawTcgplayer?: PokemonTCGTcgplayer,
    rawCardmarket?: PokemonTCGCardmarket
): PokemonPrices
{
    const tcgPrices = rawTcgplayer?.prices;

    const rawNormal: number | null | undefined = 
        tcgPrices?.normal?.market ?? 
        tcgPrices?.['1stEditionNormal']?.market;

    const rawHolofoil: number | null | undefined = 
        tcgPrices?.holofoil?.market ?? 
        tcgPrices?.['1stEditionHolofoil']?.market ??
        tcgPrices?.unlimitedHolofoil?.market;

    const rawReverseHolofoil: number | null | undefined = 
        tcgPrices?.reverseHolofoil?.market; 

    const rawCardmarketPrice: number | null | undefined = 
        rawCardmarket?.prices?.trendPrice ?? 
        rawCardmarket?.prices?.averageSellPrice;

    return {
        normal: normalizedPokemonPrice (rawNormal),
        holofoil: normalizedPokemonPrice (rawHolofoil),
        reverseHolofoil: normalizedPokemonPrice (rawReverseHolofoil),
        cardmarketTrend: normalizedPokemonPrice (rawCardmarketPrice)
    };
}

//Translates raw format legalities into PokemonLegalities.
function translatePokemonLegalities (rawLegalities?: PokemonTCGLegalities): PokemonLegalities
{
    return {
        standard: normalizePokemonLegality (rawLegalities?.standard),
        expanded: normalizePokemonLegality (rawLegalities?.expanded),
        unlimited: normalizePokemonLegality (rawLegalities?.unlimited)
    }
}

//Translates a single raw Pokemon TCG API card into the clean PokemonCard shape.
function translatePokemonCard (card: PokemonTCGCard): PokemonCard
{
    const imageUrl: string = card.images?.large || card.images?.small || '';

    let prices: PokemonPrices;
    let legalities: PokemonLegalities;

    prices = translatePokemonPrices (card.tcgplayer, card.cardmarket);
    legalities = translatePokemonLegalities (card.legalities);

    return {
        id: card.id,
        name: card.name,
        imageUrl: imageUrl,
        game: 'pokemon',
        supertype: card.supertype ?? 'Unknown',
        subtypes: card.subtypes ?? [],
        hp: card.hp ?? null,
        types: card.types ?? [],
        setName: card.set?.name ?? 'Unknown Set',
        rarity: card.rarity ?? null,
        prices: prices,
        legalities: legalities
    };
}

//Translates an entire batch of raw Pokemon cards.
function translatePokemonCardList (cards: PokemonTCGCard []): PokemonCard []
{
    return cards.map (translatePokemonCard);
}

//API route handler for GET /api/search/pokemon?q=...&&page=...
export default async function handler
(
    req: NextApiRequest,
    res: NextApiResponse <SearchAPIResponse <PokemonCard> | APIErrorResponse>
): Promise <void>
{
    if (req.method !== 'GET')
    {
        res.status(405).json ({ error: 'Method not allowed. Use GET!' });
        return;
    }

    const rawQuery: string | string [] | undefined = req.query.q;

    if (typeof rawQuery !== 'string' || rawQuery.trim() === '')
    {
        res.status(400).json({ error: 'Search query parameter "q" is required!' });
        return;
    }

    const rawPage: string | string [] | undefined = req.query.page;
    const parsedPage: number = typeof rawPage === 'string' ? parseInt (rawPage, 10) : 1;
    const apiPage: number = Number.isNaN (parsedPage) || parsedPage < 1 ? 1 : parsedPage;

    const cleanQuery: string = rawQuery.trim ();
    const luceneQuery: string = buildPokemonQuery (cleanQuery);

    if (luceneQuery === '')
    {
        const emptyResult: SearchAPIResponse <PokemonCard> =
        {
            cards: [],
            totalCards: 0,
            hasMore: false,
            apiPage: apiPage
        };

        res.status(200).json(emptyResult);
        return;
    }

    const encodedQuery: string = encodeURIComponent (luceneQuery);
    const pokemonURL: string = `https://api.pokemontcg.io/v2/cards?q=${encodedQuery}&page=${apiPage}&pageSize=${POKEMON_API_BATCH_SIZE}&select=${POKEMON_SELECT_FIELDS}`;
    
    let pokemonRes: Response;
    let rawData: PokemonTCGListResponse;
    let translatedCards: PokemonCard [];

    try 
    {
        pokemonRes = await fetchFromPokemonTCG (pokemonURL);
        
        if (pokemonRes.status === 404)
        {
            const emptyResult: SearchAPIResponse <PokemonCard> =
            {
                cards: [],
                totalCards: 0,
                hasMore: false,
                apiPage: apiPage
            };

            res.status(200).json(emptyResult);
            return;
        }

        if(!pokemonRes.ok)
        {
            // console.error (`Pokemon TCG API returned HTTP ${pokemonRes.status} for query: ${luceneQuery}`)
            res.status(pokemonRes.status).json({ error: 'Failed to fetch cards from Pokemon TCG API!' });
            return;
        }

        rawData = await parsePokemonTCGJSON (pokemonRes);
        translatedCards = translatePokemonCardList (rawData.data);

        const totalCards: number = rawData.totalCount ?? translatedCards.length;
        const hasMore: boolean = (apiPage * POKEMON_API_BATCH_SIZE) < totalCards;

        const successResult: SearchAPIResponse <PokemonCard> =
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
        console.error ('Pokemon search API error: ', error);
        res.status(500).json({ error: 'Internal server error while searching Pokemon cards!' });
    }
}
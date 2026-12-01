import type { NextApiRequest, NextApiResponse } from "next";
import 
{ 
    APIErrorResponse, 
    MagicCard, 
    MagicLegalities,
    MagicLegalityStatus,
    MagicPrices,
    SearchAPIResponse 
} from "@/types/tcg";

//Raw Scryfall sub shape for card artwork URLs.
interface ScryfallImageURIs
{
    normal?: string;
    small?: string;
}

//Raw Scryfall sub shape for double faced cards (Transform, Modal DFC etc.).
interface ScryfallCardFace
{
    mana_cost?: string;
    oracle_text?: string;
    image_uris?: ScryfallImageURIs;
}

//Raw Scryfall sub shape for market prices (uses Scryfalls snake_case keys).
interface ScryfallPrices
{
    usd?: string | null;
    usd_foil?: string | null;
    usd_etched?: string | null;
    eur?: string | null;
    eur_foil?: string | null;
}

//Raw Scryfall sub shape for format legalities.
interface ScryfallLegalities
{
    standard?: MagicLegalityStatus;
    pioneer?: MagicLegalityStatus;
    modern?: MagicLegalityStatus;
    legacy?: MagicLegalityStatus;
    vintage?: MagicLegalityStatus;
    commander?: MagicLegalityStatus;
    pauper?: MagicLegalityStatus;
    brawl?: MagicLegalityStatus;
    historic?: MagicLegalityStatus;
    timeless?: MagicLegalityStatus;
}

//Raw Scryfall card object (only typing the exact fields the translation layer needs.).
interface ScryfallCard
{
    id: string;
    name: string;
    mana_cost?: string;
    type_line: string;
    oracle_text?: string;
    set_name: string;
    rarity: string;
    image_uris?: ScryfallImageURIs;
    card_faces?: ScryfallCardFace [];
    prices?: ScryfallPrices;
    legalities?: ScryfallLegalities;
}

//Outer envelope returned by Scryfall's /cards/search endpoint.
interface ScryfallListResponse
{
    total_cards: number;
    has_more: boolean;
    data: ScryfallCard [];
}

//Sends the HTTP GET request to Scryfall with its required identification headers.
async function fetchFromScryfall (url: string): Promise <Response>
{
    const requestOptions: RequestInit = 
    {
        method: 'GET',
        headers: 
        {
            'User-Agent': 'TCGSE/1.0',
            'Accept': 'application/json'
        }
    };

    return await fetch(url, requestOptions);
}

//Reads and parses the raw HTTP response body into the typed ScryfallListResponse shape.
async function parseScryfallJSON (response: Response): Promise <ScryfallListResponse>
{
    return await response.json();
}

//Translates Scryfalls prices object into MagicPrices shape.
function translateMagicPrices (rawPrices?: ScryfallPrices): MagicPrices
{
    return {
        usd: rawPrices?.usd ?? null,
        usdFoil: rawPrices?.usd_foil ?? null,
        usdEtched: rawPrices?.usd_etched ?? null,
        eur: rawPrices?.eur ?? null,
        eurFoil: rawPrices?.eur_foil ?? null
    };
}

//Translates Scryfalls legalities object, defaulting any missing format to "not_legal".
function translateMagicLegalities (rawLegalities?: ScryfallLegalities): MagicLegalities
{
    return {
        standard: rawLegalities?.standard ?? 'not_legal',
        pioneer: rawLegalities?.pioneer ?? 'not_legal',
        modern: rawLegalities?.modern ?? 'not_legal',
        legacy: rawLegalities?.legacy ?? 'not_legal',
        vintage: rawLegalities?.vintage ?? 'not_legal',
        commander: rawLegalities?.commander ?? 'not_legal',
        pauper: rawLegalities?.pauper ?? 'not_legal',
        brawl: rawLegalities?.brawl ?? 'not_legal',
        historic: rawLegalities?.historic ?? 'not_legal',
        timeless: rawLegalities?.timeless ?? 'not_legal'
    };
}

//Translates a single raw Scryfall card object into a clean MagicCard shape.
function translateMagicCard (card: ScryfallCard): MagicCard
{
    //Double faced cards store their art, mana cost and rules text inside card_faces[0].
    const firstFace: ScryfallCardFace | undefined = card.card_faces?.[0];

    //Prefer the top level field, fall back to the first face then fall back to a safe default.
    const imageURL: string = card.image_uris?.normal || firstFace?.image_uris?.normal || '';
    const manaCost: string | null = card.mana_cost || firstFace?.mana_cost || null;
    const oracleText: string | null = card.oracle_text || firstFace?.oracle_text || null;

    //Declaring translated sub objects separately then calling their translation layer.
    let prices: MagicPrices;
    let legalities: MagicLegalities;

    prices = translateMagicPrices(card.prices);
    legalities = translateMagicLegalities(card.legalities);

    return {
        id: card.id,
        name: card.name,
        imageUrl: imageURL,
        game: 'magic',
        manaCost: manaCost,
        typeLine: card.type_line,
        oracleText: oracleText,
        setName: card.set_name,
        rarity: card.rarity,
        prices: prices,
        legalities: legalities
    };
}

//Translates an entire batch of raw Scryfall cards by passing each one through translateMagicCard.
function translateMagicCardList (cards: ScryfallCard []): MagicCard []
{
    return cards.map(translateMagicCard);
}

//API route handler for GET /api/search/magic?q=...&page=...
//Runs on the node.js server and not in the browser.
export default async function handler
(
    req: NextApiRequest,
    res: NextApiResponse <SearchAPIResponse <MagicCard> | APIErrorResponse>
): Promise <void>
{
    //Only allow HTTP GET requests (reject POST, PUT, DELETE etc.).
    if (req.method !== 'GET')
    {
        res.status(405).json({ error: 'Method not allowed. Use GET!' });
        return;
    }

    //Pull the ?q=... value out of the incoming URL.
    const rawQuery: string | string [] | undefined = req.query.q;

    //Reject the request if ?q is missing, reported twice or just blank spaces.
    if (typeof rawQuery !== 'string' || rawQuery.trim() === '')
    {
        res.status(400).json({ error: 'Search query parameter "q" is required!' });
        return;
    }

    //Pull the optional ?page=... value out of the URL and safely default it to GET.
    const rawPage: string | string [] | undefined = req.query.page;
    const parsedPage: number = typeof rawPage === 'string' ? parseInt(rawPage, 10) : 1;
    const apiPage: number = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;

    //Encode the search text so spaces and speial characters do not break the URL.
    const cleanQuery: string = rawQuery.trim();
    const encodedQuery: string = encodeURIComponent(cleanQuery);
    const scryfallURL: string = `https://api.scryfall.com/cards/search?q=${encodedQuery}&page=${apiPage}`;

    //Variables that will hold Scryfalls response and parsed output.
    let scryfallRes: Response;
    let rawData: ScryfallListResponse;
    let translatedCards: MagicCard [];

    try 
    {
        //Invoke helper function to send the network request to Scryfall.
        scryfallRes = await fetchFromScryfall(scryfallURL);

        //Scryfall returns HTTP 404 when a vlid search simply finds zero matching cards.
        if (scryfallRes.status === 404)
        {
            const emptyResult: SearchAPIResponse <MagicCard> =
            {
                cards: [],
                totalCards: 0,
                hasMore: false,
                apiPage: apiPage,
            };

            res.status(200).json(emptyResult);
            return;
        }

        //Catch any other failure from Scryfall (bad syntax, rate limit, serer down etc.).
        if (!scryfallRes.ok)
        {
            res.status(scryfallRes.status).json({ error: 'Failed to fetch cards from Scryfall!' });
            return;
        }

        //Invoke helper function to parse the JSON and grab the first cards name.
        rawData = await parseScryfallJSON(scryfallRes);
        translatedCards = translateMagicCardList(rawData.data);

        const successResult: SearchAPIResponse <MagicCard> = 
        {
            cards: translatedCards,
            totalCards: rawData.total_cards,
            hasMore: rawData.has_more,
            apiPage: apiPage,
        };

        res.status(200).json(successResult);
    }
    catch (error: unknown)
    {
        //Log the error and send a safe message to the browser.
        console.error ('Magic search API error: ', error);
        res.status(500).json({ error: "Internal server error while searching Magic cards!" });
    }
}
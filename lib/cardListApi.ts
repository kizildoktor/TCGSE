import type { NextApiRequest, NextApiResponse } from 'next';
import { DeleteCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '@/lib/dynamodb';
import { APIErrorResponse, ActiveGame, CardListResponse, SavedCardItem } from '@/types/tcg';

type CardListAPIResult =
    | CardListResponse
    | { item: SavedCardItem }
    | { deleted: boolean; cardId?: string }
    | APIErrorResponse;

//Validates that the incoming game string is one of the three supported games.
function isValidGame (value: unknown): value is ActiveGame
{
    return value === 'magic' || value === 'pokemon' || value === 'yugioh';
}

//Reusable Next.js API handler for TCGSE_Collection and TCGSE_Cart.
export async function handleCardListRequest
(
    tableName: string,
    req: NextApiRequest,
    res: NextApiResponse <CardListAPIResult>
): Promise <void>
{
    try
    {
        //Fetch all saved cards belonging to a username.
        if (req.method === 'GET')
        {
            const rawUsername: string | string [] | undefined = req.query.username;

            if (typeof rawUsername !== 'string' || rawUsername.trim () === '')
            {
                res.status(400).json({ error: 'Query parameter "username" is required.' });
                return;
            }

            const username: string = rawUsername.trim().toLowerCase();

            const result = await docClient.send
            (
                new QueryCommand
                (
                    {
                        TableName: tableName,
                        KeyConditionExpression: 'username = :u',
                        ExpressionAttributeValues: { ':u': username }
                    }
                )
            );

            const items: SavedCardItem [] = (result.Items as SavedCardItem []) ?? [];
            res.status(200).json({ items: items });
            return;
        }

        //Add a card snapshot or increment quantity by 1 if already saved.
        if (req.method === 'POST')
        {
            const rawUsername: unknown = req.body?.username;
            const rawCardId: unknown = req.body?.cardId;
            const rawGame: unknown = req.body?.game;
            const rawName: unknown = req.body?.name;
            const rawImageUrl: unknown = req.body?.imageUrl;
            const rawPrice: unknown = req.body?.price;

            if
            (
                typeof rawUsername !== 'string' ||
                typeof rawCardId !== 'string' ||
                !isValidGame (rawGame) ||
                typeof rawName !== 'string'
            )
            {
                res.status(400).json({ error: 'Missing required card fields.' });
                return;
            }

            const username: string = rawUsername.trim().toLowerCase();
            const cardId: string = rawCardId.trim ();
            const imageUrl: string = typeof rawImageUrl === 'string' ? rawImageUrl : '';
            const price: number = typeof rawPrice === 'number' && !Number.isNaN(rawPrice) ? rawPrice : 0;

            const result = await docClient.send
            (
                new UpdateCommand
                (
                    {
                        TableName: tableName,
                        Key: { username: username, cardId: cardId },
                        UpdateExpression:
                            'SET #game = :game, #name = :name, #imageUrl = :imageUrl, #price = :price, #addedAt = :addedAt, #quantity = if_not_exists(#quantity, :zero) + :inc',
                        ExpressionAttributeNames:
                        {
                            '#game': 'game',
                            '#name': 'name',
                            '#imageUrl': 'imageUrl',
                            '#price': 'price',
                            '#addedAt': 'addedAt',
                            '#quantity': 'quantity'
                        },
                        ExpressionAttributeValues:
                        {
                            ':game': rawGame,
                            ':name': rawName,
                            ':imageUrl': imageUrl,
                            ':price': price,
                            ':addedAt': new Date().toISOString(),
                            ':zero': 0,
                            ':inc': 1
                        },
                        ReturnValues: 'ALL_NEW'
                    }
                )
            );

            res.status(200).json({ item: result.Attributes as SavedCardItem });
            return;
        }

        //Update a cards exact quantity and delete the row if quantity is less than or equal to 0.
        if (req.method === 'PATCH')
        {
            const rawUsername: unknown = req.body?.username;
            const rawCardId: unknown = req.body?.cardId;
            const rawQuantity: unknown = req.body?.quantity;

            if
            (
                typeof rawUsername !== 'string' ||
                typeof rawCardId !== 'string' ||
                typeof rawQuantity !== 'number'
            )
            {
                res.status(400).json({ error: 'username, cardId, and numeric quantity are required.' });
                return;
            }

            const username: string = rawUsername.trim().toLowerCase();
            const cardId: string = rawCardId.trim();

            if (rawQuantity <= 0)
            {
                await docClient.send
                (
                    new DeleteCommand
                    (
                        {
                            TableName: tableName,
                            Key: { username: username, cardId: cardId }
                        }
                    )
                );

                res.status(200).json({ deleted: true, cardId: cardId });
                return;
            }

            const result = await docClient.send
            (
                new UpdateCommand
                (
                    {
                        TableName: tableName,
                        Key: { username: username, cardId: cardId },
                        UpdateExpression: 'SET #quantity = :quantity',
                        ExpressionAttributeNames: { '#quantity': 'quantity' },
                        ExpressionAttributeValues: { ':quantity': Math.floor (rawQuantity) },
                        ReturnValues: 'ALL_NEW'
                    }
                )
            );

            res.status(200).json({ item: result.Attributes as SavedCardItem });
            return;
        }

        //Remove a single card or clear every card for the user if clearAll is true.
        if (req.method === 'DELETE')
        {
            const rawUsername: unknown = req.body?.username ?? req.query.username;
            const rawCardId: unknown = req.body?.cardId ?? req.query.cardId;
            const clearAll: boolean = req.body?.clearAll === true || req.query.clearAll === 'true';

            if (typeof rawUsername !== 'string' || rawUsername.trim () === '')
            {
                res.status(400).json({ error: 'username is required.' });
                return;
            }

            const username: string = rawUsername.trim().toLowerCase();

            if (clearAll)
            {
                const existing = await docClient.send
                (
                    new QueryCommand
                    (
                        {
                            TableName: tableName,
                            KeyConditionExpression: 'username = :u',
                            ExpressionAttributeValues: { ':u': username }
                        }
                    )
                );

                const items: SavedCardItem [] = (existing.Items as SavedCardItem []) ?? [];

                await Promise.all
                (
                    items.map
                    (
                        function (item: SavedCardItem)
                        {
                            return docClient.send
                            (
                                new DeleteCommand
                                (
                                    {
                                        TableName: tableName,
                                        Key: { username: username, cardId: item.cardId }
                                    }
                                )
                            );
                        }
                    )
                );

                res.status(200).json({ deleted: true });
                return;
            }

            if (typeof rawCardId !== 'string' || rawCardId.trim () === '')
            {
                res.status(400).json({ error: 'cardId is required to delete a single item.' });
                return;
            }

            const cardId: string = rawCardId.trim ();

            await docClient.send
            (
                new DeleteCommand
                (
                    {
                        TableName: tableName,
                        Key: { username: username, cardId: cardId }
                    }
                )
            );

            res.status(200).json({ deleted: true, cardId: cardId });
            return;
        }

        res.status(405).json({ error: 'Method not allowed.' });
    }
    catch (error: unknown)
    {
        console.error (`Card list API error (${tableName}):`, error);
        res.status(500).json({ error: 'Database error while updating card list.' });
    }
}
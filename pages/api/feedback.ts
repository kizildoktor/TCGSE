import type { NextApiRequest, NextApiResponse } from 'next';
import crypto from 'crypto';
import { PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, FEEDBACK_TABLE } from '@/lib/dynamodb';
import { APIErrorResponse } from '@/types/tcg';

export interface FeedbackEntry
{
    feedbackId: string;
    author: string;
    category: string;
    rating: number;
    message: string;
    createdAt: string;
}

type FeedbackAPIResult =
    | { entries: FeedbackEntry [] }
    | { entry: FeedbackEntry }
    | APIErrorResponse;

export default async function handler
(
    req: NextApiRequest,
    res: NextApiResponse <FeedbackAPIResult>
): Promise <void>
{
    try
    {
        if (req.method === 'GET')
        {
            const result = await docClient.send
            (
                new ScanCommand ({ TableName: FEEDBACK_TABLE })
            );

            const entries: FeedbackEntry [] = (result.Items as FeedbackEntry []) ?? [];

            entries.sort
            (
                function (a: FeedbackEntry, b: FeedbackEntry): number
                {
                    return b.createdAt.localeCompare (a.createdAt);
                }
            );

            res.status(200).json({ entries: entries });
            return;
        }

        if (req.method === 'POST')
        {
            const rawAuthor: unknown = req.body?.author;
            const rawCategory: unknown = req.body?.category;
            const rawRating: unknown = req.body?.rating;
            const rawMessage: unknown = req.body?.message;

            if (typeof rawMessage !== 'string' || rawMessage.trim () === '')
            {
                res.status(400).json({ error: 'Please enter a feedback message.' });
                return;
            }

            const author: string =
                typeof rawAuthor === 'string' && rawAuthor.trim () !== ''
                    ? rawAuthor.trim ()
                    : 'Anonymous';

            const category: string =
                typeof rawCategory === 'string' && rawCategory.trim () !== ''
                    ? rawCategory.trim ()
                    : 'General';

            const parsedRating: number = typeof rawRating === 'number' ? rawRating : 5;
            const rating: number = Math.min (5, Math.max (1, Math.round (parsedRating)));

            const entry: FeedbackEntry =
            {
                feedbackId: crypto.randomUUID (),
                author: author,
                category: category,
                rating: rating,
                message: rawMessage.trim (),
                createdAt: new Date ().toISOString ()
            };

            await docClient.send
            (
                new PutCommand
                (
                    {
                        TableName: FEEDBACK_TABLE,
                        Item: entry
                    }
                )
            );

            res.status(201).json({ entry: entry });
            return;
        }

        res.status(405).json({ error: 'Method not allowed.' });
    }
    catch (error: unknown)
    {
        console.error ('Feedback API error:', error);
        res.status(500).json({ error: 'Database error while handling feedback.' });
    }
}
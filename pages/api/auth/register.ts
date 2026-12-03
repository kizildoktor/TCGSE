import type { NextApiRequest, NextApiResponse } from 'next';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, USERS_TABLE } from '@/lib/dynamodb';
import { hashPassword } from '@/lib/auth';
import { APIErrorResponse } from '@/types/tcg';

interface AuthSuccessResponse
{
    username: string;
}

export default async function handler
(
    req: NextApiRequest,
    res: NextApiResponse <AuthSuccessResponse | APIErrorResponse>
): Promise <void>
{
    if (req.method !== 'POST')
    {
        res.status(405).json({ error: 'Method not allowed. Use POST!' });
        return;
    }

    const rawUsername: unknown = req.body?.username;
    const rawPassword: unknown = req.body?.password;

    if (typeof rawUsername !== 'string' || typeof rawPassword !== 'string')
    {
        res.status(400).json({ error: 'Username and password are required.' });
        return;
    }

    const username: string = rawUsername.trim().toLowerCase ();
    const password: string = rawPassword.trim();

    if (username.length < 3)
    {
        res.status(400).json({ error: 'Username must be at least 3 characters.' });
        return;
    }

    if (password.length < 4)
    {
        res.status(400).json({ error: 'Password must be at least 4 characters.' });
        return;
    }

    const passwordHash: string = hashPassword (password);

    try
    {
        await docClient.send
        (
            new PutCommand
            (
                {
                    TableName: USERS_TABLE,
                    Item:
                    {
                        username: username,
                        passwordHash: passwordHash,
                        createdAt: new Date().toISOString ()
                    },
                    ConditionExpression: 'attribute_not_exists(username)'
                }
            )
        );

        res.status(201).json ({ username: username });
    }
    catch (error: unknown)
    {
        if (error instanceof Error && error.name === 'ConditionalCheckFailedException')
        {
            res.status(409).json({ error: 'That username is already taken.' });
            return;
        }

        console.error ('Register API error:', error);
        res.status(500).json({ error: 'Failed to create account.' });
    }
}
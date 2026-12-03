import type { NextApiRequest, NextApiResponse } from 'next';
import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, USERS_TABLE } from '@/lib/dynamodb';
import { verifyPassword } from '@/lib/auth';
import { APIErrorResponse } from '@/types/tcg';

interface AuthSuccessResponse
{
    username: string;
}

interface StoredUserItem
{
    username: string;
    passwordHash: string;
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

    try
    {
        const result = await docClient.send
        (
            new GetCommand
            (
                {
                    TableName: USERS_TABLE,
                    Key: { username: username }
                }
            )
        );

        const user = result.Item as StoredUserItem | undefined;

        if (!user || !verifyPassword (password, user.passwordHash))
        {
            res.status(401).json({ error: 'Invalid username or password.' });
            return;
        }

        res.status(200).json({ username: user.username });
    }
    catch (error: unknown)
    {
        console.error ('Login API error:', error);
        res.status(500).json({ error: 'Failed to log in.' });
    }
}
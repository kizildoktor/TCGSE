import type { NextApiRequest, NextApiResponse } from 'next';
import { COLLECTION_TABLE } from '@/lib/dynamodb';
import { handleCardListRequest } from '@/lib/cardListApi';

export default async function handler
(
    req: NextApiRequest,
    res: NextApiResponse
): Promise <void>
{
    await handleCardListRequest (COLLECTION_TABLE, req, res);
}
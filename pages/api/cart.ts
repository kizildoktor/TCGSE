import type { NextApiRequest, NextApiResponse } from 'next';
import { CART_TABLE } from '@/lib/dynamodb';
import { handleCardListRequest } from '@/lib/cardListApi';

export default async function handler
(
    req: NextApiRequest,
    res: NextApiResponse
): Promise <void>
{
    await handleCardListRequest (CART_TABLE, req, res);
}
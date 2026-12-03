import { DynamoDBClient, DynamoDBClientConfig } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

//DynamoDB table names used across auth, collection and cart routes.
export const USERS_TABLE: string = 'TCGSE_Users';
export const COLLECTION_TABLE: string = 'TCGSE_Collection';
export const CART_TABLE: string = 'TCGSE_Cart';
export const FEEDBACK_TABLE: string = 'TCGSE_Feedback';

//Builds the base DynamoDB client using APP_AWS_* env vars.
function createDynamoDBClient (): DynamoDBClient
{
    const region: string = process.env.APP_AWS_REGION || 'us-east-2';
    const accessKeyId: string | undefined = process.env.APP_AWS_ACCESS_KEY_ID;
    const secretAccessKey: string | undefined = process.env.APP_AWS_SECRET_ACCESS_KEY;

    const config: DynamoDBClientConfig = { region: region };

    if (accessKeyId && secretAccessKey)
    {
        config.credentials =
        {
            accessKeyId: accessKeyId,
            secretAccessKey: secretAccessKey
        };
    }

    return new DynamoDBClient (config);
}

const baseClient: DynamoDBClient = createDynamoDBClient ();

//Shared DocumentClient that automatically converts between plain JS objects and DynamoDB types.
export const docClient: DynamoDBDocumentClient = DynamoDBDocumentClient.from
(
    baseClient,
    {
        marshallOptions:
        {
            removeUndefinedValues: true
        }
    }
);
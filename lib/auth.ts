import crypto from 'crypto';

//Hashes a plaintext password with a random 16 byte salt.
export function hashPassword (password: string): string
{
    const salt: string = crypto.randomBytes (16).toString ('hex');
    const derivedKey: string = crypto.scryptSync (password, salt, 64).toString ('hex');
    return `${salt}:${derivedKey}`;
}

//Verifies a plaintext password against a stored salt:hash string.
export function verifyPassword (password: string, storedHash: string): boolean
{
    const parts: string [] = storedHash.split (':');
    if (parts.length !== 2) return false;

    const [ salt, originalHash ] = parts;
    const derivedBuffer: Buffer = crypto.scryptSync (password, salt, 64);
    const originalBuffer: Buffer = Buffer.from (originalHash, 'hex');

    if (derivedBuffer.length !== originalBuffer.length) return false;

    return crypto.timingSafeEqual (derivedBuffer, originalBuffer);
}
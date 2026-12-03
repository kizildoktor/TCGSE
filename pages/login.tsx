import styles from "@/styles/login.module.scss";

import React, { ChangeEvent, SubmitEvent, useState } from 'react';
import { NextRouter, useRouter } from 'next/router';
import { useAuthContext } from '@/context/authContext';

type AuthMode = 'login' | 'register';

export default function Login (): React.ReactElement
{
    const router: NextRouter = useRouter ();
    const { username, loginUser, logoutUser } = useAuthContext ();

    const [ mode, setMode ] = useState <AuthMode> ('login');
    const [ inputUsername, setInputUsername ] = useState <string> ('');
    const [ inputPassword, setInputPassword ] = useState <string> ('');
    const [ isSubmitting, setIsSubmitting ] = useState <boolean> (false);
    const [ errorMessage, setErrorMessage ] = useState <string | null> (null);

    function handleUsernameChange (event: ChangeEvent <HTMLInputElement>): void
    {
        setInputUsername (event.target.value);
    }

    function handlePasswordChange (event: ChangeEvent <HTMLInputElement>): void
    {
        setInputPassword (event.target.value);
    }

    function handleToggleMode (): void
    {
        setMode (mode === 'login' ? 'register' : 'login');
        setErrorMessage (null);
    }

    async function handleSubmit (event: SubmitEvent <HTMLFormElement>): Promise <void>
    {
        event.preventDefault ();
        setErrorMessage (null);
        setIsSubmitting (true);

        const endpoint: string = mode === 'login' ? '/api/auth/login' : '/api/auth/register';

        try
        {
            const response: Response = await fetch
            (
                endpoint,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    (
                        {
                            username: inputUsername,
                            password: inputPassword
                        }
                    )
                }
            );

            const data = await response.json ();

            if (!response.ok)
            {
                setErrorMessage (data.error || 'Authentication failed.');
                return;
            }

            loginUser (data.username);
            router.push ('/search');
        }
        catch (error: unknown)
        {
            console.error ('Auth submit error:', error);
            setErrorMessage ('Network error. Please try again.');
        }
        finally
        {
            setIsSubmitting (false);
        }
    }

    if (username)
    {
        return (
            <main className={styles.loginPage}>
                <h1>Account</h1>
                <p>You are currently logged in as <strong>{username}</strong>.</p>
                <button type='button' onClick={logoutUser}>
                    Log Out
                </button>
            </main>
        );
    }

    return (
        <main className={styles.loginPage}>
            <h1>{mode === 'login' ? 'Log In' : 'Create Account'}</h1>

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor='username'>Username</label>
                    <input
                        id='username'
                        type='text'
                        value={inputUsername}
                        onChange={handleUsernameChange}
                        placeholder='Enter username'
                        disabled={isSubmitting}
                        required
                    />
                </div>

                <div>
                    <label htmlFor='password'>Password</label>
                    <input
                        id='password'
                        type='password'
                        value={inputPassword}
                        onChange={handlePasswordChange}
                        placeholder='Enter password'
                        disabled={isSubmitting}
                        required
                    />
                </div>

                {errorMessage && <p role='alert'>{errorMessage}</p>}

                <button type='submit' disabled={isSubmitting}>
                    {isSubmitting ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Sign Up'}
                </button>
            </form>

            <p>
                {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                <button type='button' onClick={handleToggleMode} disabled={isSubmitting}>
                    {mode === 'login' ? 'Create one' : 'Log in'}
                </button>
            </p>
        </main>
    );
}
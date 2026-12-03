import React, { createContext, useContext, useEffect, useState } from 'react';

const AUTH_STORAGE_KEY: string = 'tcgse_username';

interface AuthContextValue
{
    username: string | null;
    isAuthLoaded: boolean;
    loginUser: (username: string) => void;
    logoutUser: () => void;
}

const AuthContext = createContext <AuthContextValue | undefined> (undefined);

interface AuthProviderProps
{
    children: React.ReactNode;
}

export function AuthProvider ({ children }: AuthProviderProps): React.ReactElement
{
    const [ username, setUsername ] = useState <string | null> (null);
    const [ isAuthLoaded, setIsAuthLoaded ] = useState <boolean> (false);

    useEffect
    (
        function ()
        {
            const savedUsername: string | null = window.localStorage.getItem (AUTH_STORAGE_KEY);
            if (savedUsername) setUsername (savedUsername);
            setIsAuthLoaded (true);
        },
        []
    );

    function loginUser (newUsername: string): void
    {
        window.localStorage.setItem (AUTH_STORAGE_KEY, newUsername);
        setUsername (newUsername);
    }

    function logoutUser (): void
    {
        window.localStorage.removeItem (AUTH_STORAGE_KEY);
        setUsername (null);
    }

    return (
        <AuthContext.Provider value={{ username, isAuthLoaded, loginUser, logoutUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuthContext (): AuthContextValue
{
    const context = useContext (AuthContext);
    if (!context)
    {
        throw new Error ('useAuthContext must be used inside an AuthProvider!');
    }
    return context;
}
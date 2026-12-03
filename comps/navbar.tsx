import styles from '@/styles/navbar.module.scss';
import React from 'react';
import Link from 'next/link';
import { NextRouter, useRouter } from 'next/router';
import GameSwitcher from './gameSwitcher';
import { useAuthContext } from '@/context/authContext';

//Represents a single navigation link in the top bar.
interface NavLinkItem
{
    href: string;
    label: string;
}

//Primary app routes
const NAV_LINKS: NavLinkItem [] =
[
    { href: '/', label: 'Home' },
    { href: '/search', label: 'Search' },
    { href: '/collection', label: 'Collection' },
    { href: '/cart', label: 'Cart' },
    { href: '/feedback', label: 'Feedback' }
]

//Global navigation bar with route links and the ative game switcher.
export default function Navbar (): React.ReactElement
{
    const router: NextRouter = useRouter ();
    const { username, logoutUser } = useAuthContext ();

    //Handler for a logout button.
    function handleLogoutClick (): void
    {
        logoutUser ();
    }

    function renderNavLink (item: NavLinkItem): React.ReactElement
    {
        const isActive: boolean = router.pathname === item.href;
        const linkClass: string = isActive ? `${styles.navLink} ${styles.activeLink}` : styles.navLink;

        return (
            <li key={item.href} className={styles.navItem}>
                <Link
                    href={item.href}
                    className={linkClass}
                    aria-current={isActive ? 'page' : undefined}
                >
                    {item.label}
                </Link>
            </li>
        );
    }

    return (
        <header className={styles.header}>
            <nav className={styles.navbar} aria-label='Main Navigation'>
                <Link href='/' className={styles.brand}>
                    TCG Search
                </Link>

                <ul className={styles.navList}>
                    {NAV_LINKS.map (renderNavLink)}

                    {
                        username === null ?
                        (
                            <li className={styles.navItem}>
                                <Link
                                    href='/login'
                                    className={router.pathname === '/login' ? `${styles.navLink} ${styles.activeLink}` : styles.navLink}
                                    aria-current={router.pathname === '/login' ? 'page' : undefined}
                                >
                                    Login
                                </Link>
                            </li>
                        ) : 
                        (
                            <li className={styles.navItem}>
                                <button
                                    type={'button'}
                                    onClick={handleLogoutClick}
                                    className={styles.navLink}
                                >
                                    Logout ({ username })
                                </button>
                            </li>
                        )
                    }
                </ul>

                <div className={styles.switcherSlot}>
                    <GameSwitcher />
                </div>
            </nav>
        </header>
    )
}
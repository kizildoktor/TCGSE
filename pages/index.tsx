import React from 'react';
import Link from 'next/link';
import { NextRouter, useRouter } from 'next/router';
import styles from '@/styles/index.module.scss';
import { useGameContext } from '@/context/gameContext';
import { useAuthContext } from '@/context/authContext';
import { ActiveGame } from '@/types/tcg';

interface GameOption
{
    id: ActiveGame;
    name: string;
    badge: string;
    description: string;
    bannerClass: string;
}

const GAME_OPTIONS: GameOption [] =
[
    {
        id: 'magic',
        name: 'Magic: The Gathering',
        badge: 'MTG',
        description: 'Search Scryfall data with mana costs, oracle text, market prices, and format legalities.',
        bannerClass: styles.magicBanner
    },
    {
        id: 'pokemon',
        name: 'Pokemon',
        badge: 'PKMN',
        description: 'Browse Pokemon cards by set, rarity, HP, types, and live TCGplayer market trends.',
        bannerClass: styles.pokemonBanner
    },
    {
        id: 'yugioh',
        name: 'Yu-Gi-Oh!',
        badge: 'YGO',
        description: 'Inspect attributes, levels, ATK/DEF stats, vendor pricing, and TCG/OCG banlist status.',
        bannerClass: styles.yugiohBanner
    }
];

export default function Home (): React.ReactElement
{
    const router: NextRouter = useRouter ();
    const { selectedGame, setSelectedGame } = useGameContext ();
    const { username } = useAuthContext ();

    function handleSelectGame (game: ActiveGame): void
    {
        setSelectedGame (game);
        router.push ('/search');
    }

    function renderGameCard (game: GameOption): React.ReactElement
    {
        const isActive: boolean = selectedGame === game.id;
        const cardClass: string = isActive
            ? `${styles.gameCard} ${styles.gameCardActive}`
            : styles.gameCard;

        return (
            <button
                key={game.id}
                type='button'
                onClick={() => handleSelectGame (game.id)}
                className={cardClass}
            >
                <div className={`${styles.gameCardBanner} ${game.bannerClass}`}>
                    <span className={styles.gameBadge}>{game.badge}</span>
                </div>

                <div className={styles.gameCardBody}>
                    <h3 className={styles.gameCardTitle}>{game.name}</h3>
                    <p className={styles.gameCardDescription}>{game.description}</p>
                    <span className={styles.gameCardAction}>Search cards &rarr;</span>
                </div>
            </button>
        );
    }

    return (
        <main id='landingPage' className={styles.landingPageContainer}>
            <section className={styles.hero}>
                <div className={styles.heroInner}>
                    <div className={styles.heroContent}>
                        <h1 className={styles.heroTitle}>Find your next card</h1>
                        <p className={styles.heroSubtitle}>
                            Search cards across your favorite trading card games
                        </p>

                        <div className={styles.heroActions}>
                            <Link href='/search' className={styles.primaryCta}>
                                Search cards
                            </Link>

                            {
                                username === null ?
                                (
                                    <>
                                        <Link href='/login' className={styles.secondaryCta}>
                                            Sign in
                                        </Link>
                                        <Link href='/login' className={styles.accentBlueCta}>
                                            Sign up
                                        </Link>
                                    </>
                                ) :
                                (
                                    <>
                                        <Link href='/collection' className={styles.secondaryCta}>
                                            My Collection
                                        </Link>
                                        <Link href='/cart' className={styles.accentBlueCta}>
                                            View Cart
                                        </Link>
                                    </>
                                )
                            }
                        </div>
                    </div>

                    <div className={styles.heroVisual}>
                        <div className={styles.heroImageFrame}>
                            <img
                                src='/custom-trading-cards-banner.png'
                                alt='Trading cards floating over a neon lit tabletop'
                                className={styles.heroImage}
                            />
                        </div>
                    </div>
                </div>
            </section>

            <section className={styles.gamesSection}>
                <div className={styles.sectionHeader}>
                    <h2 className={styles.sectionTitle}>Choose a game</h2>
                    <p className={styles.sectionSubtitle}>
                        Pick a trading card game below to jump straight into live search and pricing.
                    </p>
                </div>

                <div className={styles.gameGrid}>
                    {GAME_OPTIONS.map (renderGameCard)}
                </div>
            </section>

            <section className={styles.featuresSection}>
                <div className={styles.featureGrid}>
                    <article className={styles.featureCard}>
                        <h3>Cross-Game Search</h3>
                        <p>
                            Switch seamlessly between Magic: The Gathering, Pokemon, and Yu-Gi-Oh! with cached pagination and instant market pricing.
                        </p>
                        <Link href='/search' className={styles.featureLink}>
                            Start searching &rarr;
                        </Link>
                    </article>

                    <article className={styles.featureCard}>
                        <h3>Personal Collection</h3>
                        <p>
                            Save cards you own, filter your binder by game, adjust quantities, and track your collection&apos;s estimated value.
                        </p>
                        <Link href='/collection' className={styles.featureLink}>
                            Open collection &rarr;
                        </Link>
                    </article>

                    <article className={styles.featureCard}>
                        <h3>Shopping Cart</h3>
                        <p>
                            Stage cards you plan to pick up, review unit prices and line totals, and run through demo checkout in one click.
                        </p>
                        <Link href='/cart' className={styles.featureLink}>
                            Go to cart &rarr;
                        </Link>
                    </article>
                </div>
            </section>
        </main>
    );
}
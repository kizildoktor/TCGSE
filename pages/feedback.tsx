import styles from '@/styles/feedback.module.scss';
import React, { ChangeEvent, SubmitEvent, useEffect, useState } from 'react';
import { useAuthContext } from '@/context/authContext';
import type { FeedbackEntry } from '@/pages/api/feedback';

export default function Feedback (): React.ReactElement
{
    const { username } = useAuthContext ();

    const [ author, setAuthor ] = useState <string> ('');
    const [ category, setCategory ] = useState <string> ('General');
    const [ rating, setRating ] = useState <number> (5);
    const [ message, setMessage ] = useState <string> ('');

    const [ entries, setEntries ] = useState <FeedbackEntry []> ([]);
    const [ isLoading, setIsLoading ] = useState <boolean> (false);
    const [ isSubmitting, setIsSubmitting ] = useState <boolean> (false);
    const [ statusMessage, setStatusMessage ] = useState <string | null> (null);
    const [ errorMessage, setErrorMessage ] = useState <string | null> (null);

    //Pre fill author field if a user is logged in.
    useEffect
    (
        function ()
        {
            if (username && author === '')
            {
                setAuthor (username);
            }
        },
        [ username ]
    );

    //Load existing feedback entries on page mount.
    useEffect
    (
        function ()
        {
            async function loadFeedback (): Promise <void>
            {
                setIsLoading (true);

                try
                {
                    const response: Response = await fetch ('/api/feedback');
                    const data = await response.json ();

                    if (response.ok && Array.isArray (data.entries))
                    {
                        setEntries (data.entries);
                    }
                }
                catch (error: unknown)
                {
                    console.error ('Load feedback error:', error);
                }
                finally
                {
                    setIsLoading (false);
                }
            }

            loadFeedback ();
        },
        []
    );

    function handleAuthorChange (event: ChangeEvent <HTMLInputElement>): void
    {
        setAuthor (event.target.value);
    }

    function handleCategoryChange (event: ChangeEvent <HTMLSelectElement>): void
    {
        setCategory (event.target.value);
    }

    function handleRatingChange (event: ChangeEvent <HTMLSelectElement>): void
    {
        setRating (parseInt (event.target.value, 10));
    }

    function handleMessageChange (event: ChangeEvent <HTMLTextAreaElement>): void
    {
        setMessage (event.target.value);
    }

    async function handleSubmit (event: SubmitEvent <HTMLFormElement>): Promise <void>
    {
        event.preventDefault ();
        setErrorMessage (null);
        setStatusMessage (null);

        if (message.trim () === '')
        {
            setErrorMessage ('Please enter a message before submitting.');
            return;
        }

        setIsSubmitting (true);

        try
        {
            const response: Response = await fetch
            (
                '/api/feedback',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify
                    (
                        {
                            author: author || username || 'Anonymous',
                            category: category,
                            rating: rating,
                            message: message
                        }
                    )
                }
            );

            const data = await response.json ();

            if (!response.ok)
            {
                setErrorMessage (data.error || 'Failed to submit feedback.');
                return;
            }

            setEntries
            (
                function (prev: FeedbackEntry []): FeedbackEntry []
                {
                    return [ data.entry as FeedbackEntry, ...prev ];
                }
            );

            setMessage ('');
            setStatusMessage ('Thanks for your feedback!');
        }
        catch (error: unknown)
        {
            console.error ('Submit feedback error:', error);
            setErrorMessage ('Network error while submitting feedback.');
        }
        finally
        {
            setIsSubmitting (false);
        }
    }

    function renderFeedbackEntry (entry: FeedbackEntry): React.ReactElement
    {
        const formattedDate: string = new Date (entry.createdAt).toLocaleString ();

        return (
            <article key={entry.feedbackId}>
                <div>
                    <strong>{entry.author}</strong> — {entry.category} — Rating: {entry.rating}/5
                </div>
                <p>{entry.message}</p>
                <small>{formattedDate}</small>
            </article>
        );
    }

    return (
        <main className={styles.feedbackPage}>
            <h1>Feedback</h1>
            <p>Share bugs, suggestions or thoughts about TCG Search Engine.</p>

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor='feedbackAuthor'>Name / Username</label>
                    <input
                        id='feedbackAuthor'
                        type='text'
                        value={author}
                        onChange={handleAuthorChange}
                        placeholder='Anonymous'
                        disabled={isSubmitting}
                    />
                </div>

                <div>
                    <label htmlFor='feedbackCategory'>Category</label>
                    <select
                        id='feedbackCategory'
                        value={category}
                        onChange={handleCategoryChange}
                        disabled={isSubmitting}
                    >
                        <option value='General'>General</option>
                        <option value='Feature Request'>Feature Request</option>
                        <option value='Bug Report'>Bug Report</option>
                        <option value='UI / Design'>UI / Design</option>
                    </select>
                </div>

                <div>
                    <label htmlFor='feedbackRating'>Rating</label>
                    <select
                        id='feedbackRating'
                        value={rating}
                        onChange={handleRatingChange}
                        disabled={isSubmitting}
                    >
                        <option value={5}>5 - Excellent</option>
                        <option value={4}>4 - Good</option>
                        <option value={3}>3 - Okay</option>
                        <option value={2}>2 - Needs Work</option>
                        <option value={1}>1 - Poor</option>
                    </select>
                </div>

                <div>
                    <label htmlFor='feedbackMessage'>Message</label>
                    <textarea
                        id='feedbackMessage'
                        rows={4}
                        value={message}
                        onChange={handleMessageChange}
                        placeholder='Tell us what you think...'
                        disabled={isSubmitting}
                        required
                    />
                </div>

                {errorMessage && <p role='alert'>{errorMessage}</p>}
                {statusMessage && <p role='status'>{statusMessage}</p>}

                <button type='submit' disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
                </button>
            </form>

            <section>
                <h2>Recent Feedback ({entries.length})</h2>
                {isLoading && <p>Loading feedback...</p>}
                {!isLoading && entries.length === 0 && <p>No feedback submitted yet.</p>}
                {!isLoading && entries.length > 0 && <div>{entries.map (renderFeedbackEntry)}</div>}
            </section>
        </main>
    );
}
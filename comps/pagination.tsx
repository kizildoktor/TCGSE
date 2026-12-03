import styles from '@/styles/pagination.module.scss';

//Props accepted by the reusable Pagination bar.
export interface PaginationProps
{
    currentPage: number;
    totalItems: number;
    loadedItems: number;
    itemsPerPage: number;
    hasMore: boolean;
    isLoading: boolean;
    onPageChange (page: number): void;
}

//Props accepted by a single numbered page button inside the bar.
interface PageButtonProps
{
    pageNumber: number;
    isCurrentPage: boolean;
    isDisabled: boolean;
    onPageChange (page: number): void;
}

//Calculates the highest UI page the user can click without creating gaps in the cached array.
function calculateMaxSelectablePage
(
    loadedItems: number,
    itemsPerPage: number,
    totalPages: number,
    hasMore: boolean
): number
{
    const loadedPages: number = Math.ceil (loadedItems / itemsPerPage);
    const nextReachablePage: number = hasMore ? loadedPages + 1 : totalPages;

    return Math.min (totalPages, nextReachablePage);
}

//Builds a sliding window of up to 5 consecutive page numbers centered on the current page.
function buildPageWindow (currentPage: number, maxSelectablePage: number): number []
{
    const maxButtons: number = 5;
    let startPage: number = Math.max (1, currentPage - 2);
    let endPage: number = Math.min (maxSelectablePage, startPage + maxButtons - 1);

    //If the user is near the end shift the window left so 5 buttons are still displayed.
    if (endPage - startPage + 1 < maxButtons) startPage = Math.max (1, endPage - maxButtons + 1);

    const pageNumbers: number [] = [];

    for (let page: number = startPage; page <= endPage; page++) pageNumbers.push(page);

    return pageNumbers;
}

//Renders one numbered button with its own click handler.
function PageButton
(
    { pageNumber, isCurrentPage, isDisabled, onPageChange }: PageButtonProps
): React.ReactElement
{
    function handleClick (): void 
    {
        onPageChange (pageNumber);
    }

    return (
        <button
            type='button'
            onClick={handleClick}
            disabled={isCurrentPage || isDisabled}
            aria-current={isCurrentPage ? 'page' : undefined}
        >
            {pageNumber}
        </button>
    )
}

//Reusable pagination bar shared across Magic, Pokemon and Yugioh search results.
export default function Pagination 
(
    {
        currentPage,
        totalItems,
        loadedItems,
        itemsPerPage,
        hasMore,
        isLoading,
        onPageChange
    }: PaginationProps
): React.ReactElement | null
{
    //Calculate total UI pages across all matching cards.
    const totalPages: number = Math.ceil (totalItems / itemsPerPage);

    //Hide the pagination bar comlpetely when there is only 0 or 1 page of results.
    if (totalPages <= 1) return null;

    //Declaring pagination variables separately then calling the helper functions.
    let maxSelectablePage: number;
    let visiblePages: number [];

    maxSelectablePage = calculateMaxSelectablePage (loadedItems, itemsPerPage, totalPages, hasMore);
    visiblePages = buildPageWindow (currentPage, maxSelectablePage);

    //Handler for stepping back one UI page.
    function handlePreviousClick (): void
    {
        if (currentPage > 1) onPageChange (currentPage - 1);
    }

    //Handler for stepping forward one UI page.
    function handleNextClick (): void
    {
        if (currentPage < maxSelectablePage) onPageChange (currentPage + 1);
    }

    //Mapper function passed into visiblePages.map() to render each numbered button.
    function renderPageButton (pageNumber: number): React.ReactElement
    {
        return (
            <PageButton
                key={pageNumber}
                pageNumber={pageNumber}
                isCurrentPage={pageNumber === currentPage}
                isDisabled={isLoading}
                onPageChange={onPageChange}
            />
        )
    }

    return (
        <nav aria-label='Search Results Pagination' className={styles.pagination}>
            
            <button
                type='button'
                onClick={handlePreviousClick}
                disabled={currentPage <= 1 || isLoading}
            >
                Previous
            </button>

            {visiblePages.map (renderPageButton)}

            <button
                type='button'
                onClick={handleNextClick}
                disabled={currentPage >= maxSelectablePage || isLoading}
            >
                Next
            </button>

            <p>
                Page {currentPage} of {totalPages} ({totalItems} cards)
            </p>

        </nav>
    )
}
import { Fragment, useEffect, useRef } from 'react'
import type { CrossrefAuthor, CrossrefWork } from '../lib/crossref'
import { authorLine, doiUrl, parseYear, typeLabel } from '../lib/crossref'
import type { ReadingStatus } from '../lib/storage'
import { STATUS_LABELS, STATUSES } from '../lib/storage'
import { useWork } from '../hooks/useWork'
import { CitationActions } from './CitationActions'
import { PdfLink } from './PdfLink'
import { ReferenceList } from './ReferenceList'
import { RelatedPapers } from './RelatedPapers'

type Props = {
  doi: string
  onBack: () => void
  onOpenDoi: (doi: string) => void
  onSearch?: (query: string) => void
  saved: boolean
  status?: ReadingStatus
  isSaved: (doi: string) => boolean
  onSave: (work: CrossrefWork) => void
  onStatus?: (doi: string, status: ReadingStatus) => void
  onRemove?: (doi: string) => void
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function authorDisplay(author: CrossrefAuthor): string {
  return author.family ?? author.name ?? ''
}

function authorSearchQuery(author: CrossrefAuthor): string {
  const full = [author.given, author.family].filter(Boolean).join(' ')
  return full || author.name || ''
}

export function WorkDetail({
  doi,
  onBack,
  onOpenDoi,
  onSearch,
  saved,
  status,
  isSaved,
  onSave,
  onStatus,
  onRemove,
}: Props) {
  const { work, loading, error, retry } = useWork(doi)
  const heading = useRef<HTMLHeadingElement>(null)

  // Move focus to the paper once it renders, so keyboard and screen-reader users land here.
  useEffect(() => {
    if (work) heading.current?.focus()
  }, [work])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.altKey && event.key === 'ArrowLeft') {
        event.preventDefault()
        onBack()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isEditableTarget(event.target)) return
      if (event.key === 'Escape' || event.key === 'b' || event.key === 'B') {
        event.preventDefault()
        onBack()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onBack])

  const authors = (work?.author ?? []).filter((author) => authorDisplay(author).length > 0)
  const journal = work?.['container-title']?.[0]

  return (
    <div className="detail">
      <button type="button" className="btn btn-ghost back" onClick={onBack}>
        <span aria-hidden="true">←</span> Back
      </button>

      {loading && (
        <div className="detail-skeleton" role="status" aria-busy="true" aria-label="Loading paper">
          <div className="skeleton-line w-80" />
          <div className="skeleton-line w-50" />
          <div className="skeleton-line w-60" />
        </div>
      )}

      {!loading && error && (
        <div className="state error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && work && (
        <article>
          <h1 ref={heading} tabIndex={-1}>
            {work.title?.[0] ?? work.subtitle?.[0] ?? `Untitled record (${work.DOI})`}
          </h1>

          {authors.length > 0 && (
            <p className="detail-authors">
              {onSearch
                ? authors.map((author, index) => (
                    <Fragment key={`${authorDisplay(author)}-${index}`}>
                      {index > 0 && ', '}
                      <button
                        type="button"
                        className="link-chip"
                        onClick={() => onSearch(authorSearchQuery(author))}
                        title={`Search works by ${authorSearchQuery(author)}`}
                      >
                        {authorDisplay(author)}
                      </button>
                    </Fragment>
                  ))
                : authorLine(work)}
            </p>
          )}

          <div className="btn-row detail-actions">
            {saved ? (
              <>
                {onStatus && status ? (
                  <label className="citation-style">
                    <span className="visually-hidden">Reading status</span>
                    <select
                      className="filter-input"
                      value={status}
                      onChange={(event) => onStatus(work.DOI, event.target.value as ReadingStatus)}
                    >
                      {STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {STATUS_LABELS[option]}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <button type="button" className="btn" disabled>
                    In library
                  </button>
                )}
                {onRemove && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onRemove(work.DOI)}
                  >
                    Remove
                  </button>
                )}
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => onSave(work)}>
                Save to library
              </button>
            )}
            <CitationActions work={work} />
            <PdfLink work={work} />
          </div>

          <dl className="meta-grid">
            {journal && (
              <div>
                <dt>Journal</dt>
                <dd>
                  {onSearch ? (
                    <button
                      type="button"
                      className="link-chip"
                      onClick={() => onSearch(journal)}
                      title={`Search works in ${journal}`}
                    >
                      {journal}
                    </button>
                  ) : (
                    journal
                  )}
                </dd>
              </div>
            )}
            {parseYear(work) && (
              <div>
                <dt>Year</dt>
                <dd>{parseYear(work)}</dd>
              </div>
            )}
            {typeLabel(work.type) && (
              <div>
                <dt>Type</dt>
                <dd>{typeLabel(work.type)}</dd>
              </div>
            )}
            {(work.volume || work.issue) && (
              <div>
                <dt>Volume / issue</dt>
                <dd>{[work.volume, work.issue && `(${work.issue})`].filter(Boolean).join(' ')}</dd>
              </div>
            )}
            {work.page && (
              <div>
                <dt>Pages</dt>
                <dd>{work.page}</dd>
              </div>
            )}
            {work.publisher && (
              <div>
                <dt>Publisher</dt>
                <dd>{work.publisher}</dd>
              </div>
            )}
            <div>
              <dt>DOI</dt>
              <dd>
                <a href={doiUrl(work.DOI)} target="_blank" rel="noreferrer">
                  {work.DOI}
                </a>
              </dd>
            </div>
            {typeof work['is-referenced-by-count'] === 'number' && (
              <div>
                <dt>Cited by</dt>
                <dd>{work['is-referenced-by-count'].toLocaleString()}</dd>
              </div>
            )}
          </dl>

          {work.abstract && (
            <section className="abstract">
              <h3>Abstract</h3>
              <p>{work.abstract}</p>
            </section>
          )}

          <ReferenceList references={work.reference} onOpenDoi={onOpenDoi} />

          <RelatedPapers work={work} isSaved={isSaved} onOpenDoi={onOpenDoi} />
        </article>
      )}
    </div>
  )
}

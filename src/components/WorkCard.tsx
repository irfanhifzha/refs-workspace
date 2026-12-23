import type { CrossrefWork } from '../lib/crossref'
import { authorLine, parseYear, typeLabel, workTitle } from '../lib/crossref'

type Props = {
  work: CrossrefWork
  saved: boolean
  onOpen: (doi: string) => void
  onSave?: (work: CrossrefWork) => void
  onRemove?: (doi: string) => void
  onCopyDoi?: (doi: string) => void
}

export function WorkCard({ work, saved, onOpen, onSave, onRemove, onCopyDoi }: Props) {
  const meta = [
    authorLine(work, true),
    work['container-title']?.[0],
    parseYear(work),
  ]
    .filter(Boolean)
    .join(' · ')

  const citations = work['is-referenced-by-count']
  const showActions = Boolean(onSave || onRemove || onCopyDoi)

  return (
    <li className="work-card">
      <button type="button" className="work-card-title" onClick={() => onOpen(work.DOI)}>
        {workTitle(work)}
      </button>
      {meta && <p className="work-meta">{meta}</p>}
      <div className="work-card-foot">
        <div className="work-tags">
          {typeLabel(work.type) && <span className="tag">{typeLabel(work.type)}</span>}
          {typeof citations === 'number' && (
            <span className="tag">{citations.toLocaleString()} citations</span>
          )}
          {saved && <span className="tag tag-saved">Saved</span>}
        </div>
        {showActions && (
          <div className="work-card-actions">
            {(onSave || onRemove) && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => (saved ? onRemove?.(work.DOI) : onSave?.(work))}
              >
                {saved ? 'Remove' : 'Save'}
              </button>
            )}
            {onCopyDoi && (
              <button type="button" className="btn btn-sm" onClick={() => onCopyDoi(work.DOI)}>
                Copy DOI
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  )
}

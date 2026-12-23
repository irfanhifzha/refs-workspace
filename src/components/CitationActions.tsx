import { useEffect, useRef, useState } from 'react'
import type { CrossrefWork } from '../lib/crossref'
import { doiUrl } from '../lib/crossref'
import type { CitationStyle } from '../lib/citations'
import { CITATION_STYLES, formatCitation, toBibtex } from '../lib/citations'
import { copyToClipboard } from '../lib/clipboard'

type CopyKind = 'citation' | 'bibtex' | 'doi'
type Copied = CopyKind | null

function styleLabel(style: CitationStyle) {
  return CITATION_STYLES.find((option) => option.value === style)?.label ?? style
}

export function CitationActions({ work }: { work: CrossrefWork }) {
  const [style, setStyle] = useState<CitationStyle>('apa')
  const [copied, setCopied] = useState<Copied>(null)
  const [failed, setFailed] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function textFor(kind: CopyKind): string {
    switch (kind) {
      case 'bibtex':
        return toBibtex(work)
      case 'doi':
        return doiUrl(work.DOI)
      case 'citation':
        return formatCitation(style, work)
    }
  }

  function announcementFor(kind: Copied): string {
    switch (kind) {
      case 'citation':
        return `${styleLabel(style)} citation copied`
      case 'bibtex':
        return 'BibTeX entry copied'
      case 'doi':
        return 'DOI link copied'
      case null:
        return ''
    }
  }

  async function copy(kind: CopyKind) {
    try {
      await copyToClipboard(textFor(kind))
      setCopied(kind)
      setFailed(false)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(null), 2000)
    } catch {
      setCopied(null)
      setFailed(true)
    }
  }

  return (
    <div className="citation-actions">
      <div className="btn-row">
        <label className="citation-style">
          <span className="visually-hidden">Citation style</span>
          <select
            className="filter-input"
            value={style}
            onChange={(event) => setStyle(event.target.value as CitationStyle)}
          >
            {CITATION_STYLES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn" onClick={() => copy('citation')}>
          {copied === 'citation' ? 'Copied' : 'Copy citation'}
        </button>
        <button type="button" className="btn" onClick={() => copy('bibtex')}>
          {copied === 'bibtex' ? 'Copied BibTeX' : 'Copy BibTeX'}
        </button>
        <button type="button" className="btn" onClick={() => copy('doi')}>
          {copied === 'doi' ? 'Copied DOI link' : 'Copy DOI link'}
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {announcementFor(copied)}
      </p>
      {failed && <p className="hint">Could not access the clipboard. Select the citation manually.</p>}
    </div>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { DevGallery } from './components/DevGallery'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LibraryView } from './components/LibraryView'
import { SearchView } from './components/SearchView'
import { Toast } from './components/Toast'
import { WorkDetail } from './components/WorkDetail'
import { useCrossrefSearch } from './hooks/useCrossrefSearch'
import { useLibrary } from './hooks/useLibrary'
import { useRoute } from './hooks/useRoute'
import type { CrossrefWork, SearchFilters } from './lib/crossref'
import { doiUrl, parseDoiInput } from './lib/crossref'
import { copyToClipboard } from './lib/clipboard'
import { goBack, initializeRouter, navigate } from './lib/router'
import type { ReadingStatus } from './lib/storage'
import {
  loadSearchHistory,
  rememberSearch,
  saveSearchHistory,
  STATUS_LABELS,
} from './lib/storage'
import type { Theme } from './lib/theme'
import { applyTheme, loadTheme, saveTheme, THEME_LABELS, THEMES } from './lib/theme'
import './App.css'

function App() {
  const route = useRoute()
  const searchQuery = route.name === 'search' ? route.query : ''
  const search = useCrossrefSearch(searchQuery, {
    from: route.name === 'search' ? route.from : undefined,
    to: route.name === 'search' ? route.to : undefined,
    type: route.name === 'search' ? route.type : undefined,
    abstract: route.name === 'search' ? route.abstract : undefined,
    references: route.name === 'search' ? route.references : undefined,
    fullText: route.name === 'search' ? route.fullText : undefined,
    sort: route.name === 'search' ? route.sort : 'relevance',
  })
  const library = useLibrary()
  const [history, setHistory] = useState(loadSearchHistory)
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2400)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  useEffect(() => {
    initializeRouter()
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    saveSearchHistory(history)
  }, [history])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [route])

  const openPaper = useCallback((doi: string) => {
    navigate({ name: 'paper', doi })
  }, [])

  const back = useCallback(() => {
    goBack({ name: 'search', query: '', sort: 'relevance' })
  }, [])

  const openTab = useCallback((tab: 'search' | 'library') => {
    navigate(
      tab === 'search' ? { name: 'search', query: '', sort: 'relevance' } : { name: 'library' },
    )
  }, [])

  const submitSearch = useCallback(
    (value: string) => {
      const query = value.trim()
      // A DOI, doi.org URL, or Crossref JSON goes straight to the detail view.
      const doi = parseDoiInput(query)
      if (doi) {
        navigate({ name: 'paper', doi })
        return
      }
      setHistory((current) => rememberSearch(current, query))
      if (route.name === 'search' && route.query === query) return
      // Refining a search should not fill the back button with old queries.
      navigate(
        {
          name: 'search',
          query,
          from: route.name === 'search' ? route.from : undefined,
          to: route.name === 'search' ? route.to : undefined,
          type: route.name === 'search' ? route.type : undefined,
          abstract: route.name === 'search' ? route.abstract : undefined,
          references: route.name === 'search' ? route.references : undefined,
          fullText: route.name === 'search' ? route.fullText : undefined,
          sort: route.name === 'search' ? route.sort : 'relevance',
        },
        { replace: route.name === 'search' },
      )
    },
    [route],
  )

  const updateFilters = useCallback(
    (filters: SearchFilters) => {
      navigate(
        {
          name: 'search',
          query: route.name === 'search' ? route.query : '',
          ...filters,
        },
        { replace: true },
      )
    },
    [route],
  )

  const clearHistory = useCallback(() => setHistory([]), [])

  const saveWork = useCallback(
    (work: CrossrefWork) => {
      library.add(work)
      showToast('Saved to library')
    },
    [library, showToast],
  )

  const removeWork = useCallback(
    (doi: string) => {
      library.remove(doi)
      showToast('Removed from library')
    },
    [library, showToast],
  )

  const setWorkStatus = useCallback(
    (doi: string, status: ReadingStatus) => {
      library.setStatus(doi, status)
      showToast(`Marked as ${STATUS_LABELS[status]}`)
    },
    [library, showToast],
  )

  const copyDoiLink = useCallback(
    (doi: string) => {
      copyToClipboard(doiUrl(doi))
        .then(() => showToast('DOI link copied'))
        .catch(() => showToast('Could not copy DOI link'))
    },
    [showToast],
  )

  const searchFor = useCallback((value: string) => {
    const query = value.trim()
    if (!query) return
    setHistory((current) => rememberSearch(current, query))
    navigate({ name: 'search', query, sort: 'relevance' })
  }, [])

  const paperEntry =
    route.name === 'paper'
      ? library.entries.find((entry) => entry.doi === route.doi)
      : undefined

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="app-header">
        <button type="button" className="brand" onClick={() => openTab('search')}>
          Refs Workspace
        </button>

        <div className="header-tools">
          <label className="theme-control">
            <span className="visually-hidden">Theme</span>
            <select
              className="theme-select"
              value={theme}
              onChange={(event) => {
                const next = event.target.value as Theme
                setTheme(next)
                saveTheme(next)
              }}
            >
              {THEMES.map((option) => (
                <option key={option} value={option}>
                  {THEME_LABELS[option]}
                </option>
              ))}
            </select>
          </label>

          <nav className="nav" aria-label="Main">
            <button
              type="button"
              aria-current={route.name === 'search' ? 'page' : undefined}
              onClick={() => openTab('search')}
            >
              Search
            </button>
            <button
              type="button"
              aria-current={route.name === 'library' ? 'page' : undefined}
              onClick={() => openTab('library')}
            >
              Library
              {library.ready && library.entries.length > 0 && (
                <span className="count">{library.entries.length}</span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main id="main" className="app-main" tabIndex={-1}>
        <ErrorBoundary>
          {route.name === 'search' && (
            <SearchView
              key={searchQuery}
              query={searchQuery}
              filters={{
                from: route.from,
                to: route.to,
                type: route.type,
                abstract: route.abstract,
                references: route.references,
                fullText: route.fullText,
                sort: route.sort,
              }}
              search={search}
              history={history}
              onSubmit={submitSearch}
              onFiltersChange={updateFilters}
              onClearHistory={clearHistory}
              onOpen={openPaper}
              onSave={saveWork}
              onRemove={removeWork}
              onCopyDoi={copyDoiLink}
              isSaved={library.isSaved}
            />
          )}

          {route.name === 'library' && (
            <LibraryView
              entries={library.entries}
              ready={library.ready}
              onOpen={openPaper}
              onRemove={removeWork}
              onStatus={setWorkStatus}
              onNote={library.setNote}
              onMove={library.move}
              onRefresh={library.refreshStale}
              onImport={library.importEntries}
            />
          )}

          {route.name === 'dev' && <DevGallery />}

          {route.name === 'paper' && (
            <WorkDetail
              key={route.doi}
              doi={route.doi}
              onBack={back}
              onOpenDoi={openPaper}
              onSearch={searchFor}
              saved={library.isSaved(route.doi)}
              status={paperEntry?.status}
              isSaved={library.isSaved}
              onSave={saveWork}
              onStatus={setWorkStatus}
              onRemove={removeWork}
            />
          )}
        </ErrorBoundary>
      </main>

      <Toast message={toast} />

      {import.meta.env.DEV && (
        <footer className="app-footer">
          <a href="/dev">Component gallery</a>
        </footer>
      )}
    </div>
  )
}

export default App

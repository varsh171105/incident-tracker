import { useCallback } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { listIncidents } from '../api/incidents.js';
import { EmptyState, ErrorBanner, Loading, Notice } from '../components/Feedback.jsx';
import FilterBar from '../components/FilterBar.jsx';
import IncidentList from '../components/IncidentList.jsx';
import Pagination from '../components/Pagination.jsx';
import { useApi } from '../hooks/useApi.js';
import styles from './Page.module.css';

const PAGE_SIZE = 10;
const DEFAULTS = { search: '', status: '', severity: '', service: '', sort: 'newest' };

/**
 * Searchable, filterable list of incidents.
 * Filters live in the URL (?status=active&severity=high...), so a filtered
 * view survives a refresh and can be shared as a link.
 */
export default function IncidentsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = {
    search: searchParams.get('search') ?? DEFAULTS.search,
    status: searchParams.get('status') ?? DEFAULTS.status,
    severity: searchParams.get('severity') ?? DEFAULTS.severity,
    service: searchParams.get('service') ?? DEFAULTS.service,
    sort: searchParams.get('sort') ?? DEFAULTS.sort,
  };
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const hasFilters = Boolean(
    filters.search || filters.status || filters.severity || filters.service,
  );

  const { data, error, loading, reload } = useApi(
    (signal) => listIncidents({ ...filters, page, limit: PAGE_SIZE }, { signal }),
    [searchParams.toString()],
  );

  /** Merges filter changes into the URL. Changing a filter goes back to page 1. */
  const updateFilters = useCallback(
    (changes) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || value === DEFAULTS[key]) next.delete(key);
            else next.set(key, value);
          }
          next.delete('page');
          return next;
        },
        // Typing in the search box should not create a history entry per word.
        { replace: 'search' in changes || 'service' in changes },
      );
    },
    [setSearchParams],
  );

  const goToPage = (nextPage) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (nextPage <= 1) next.delete('page');
      else next.set('page', String(nextPage));
      return next;
    });
    window.scrollTo({ top: 0 });
  };

  const clearFilters = () => setSearchParams({});

  return (
    <>
      <title>Incidents · Incident Tracker</title>
      <header className={styles.header}>
        <div>
          <p className="eyebrow">All incidents</p>
          <h1 className={styles.title}>Incidents</h1>
        </div>
        {hasFilters && (
          <button type="button" className="text-button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </header>

      <Notice>{location.state?.notice}</Notice>
      <FilterBar values={filters} onChange={updateFilters} />
      <ErrorBanner error={error} onRetry={reload} />

      {!data && loading && <Loading label="Loading incidents…" />}

      {data && data.data.length === 0 && (
        <EmptyState
          title={hasFilters ? 'No incidents match these filters.' : 'No incidents yet.'}
          action={
            hasFilters ? (
              <button type="button" className="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <Link to="/incidents/new" className="button button--primary">
                Report incident
              </Link>
            )
          }
        >
          {hasFilters
            ? 'Try a different search or fewer filters.'
            : 'When something breaks, report it so the team can track it to resolution.'}
        </EmptyState>
      )}

      {data && data.data.length > 0 && (
        <div aria-busy={loading}>
          <IncidentList incidents={data.data} />
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            onPageChange={goToPage}
          />
        </div>
      )}
    </>
  );
}

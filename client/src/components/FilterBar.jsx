import { useEffect, useState } from 'react';
import {
  SEVERITIES,
  SEVERITY_META,
  SORT_OPTIONS,
  STATUSES,
  STATUS_META,
} from '../constants/incident.js';
import styles from './FilterBar.module.css';

const SEARCH_DELAY_MS = 300;

/**
 * Search box, service box and filter dropdowns for the incident list.
 * The text boxes wait until the user stops typing for a moment before
 * updating the filters, so we don't send a request on every keystroke.
 *
 * @param {{ values: { search: string, status: string, severity: string,
 *                     service: string, sort: string },
 *           onChange: (changes: object) => void }} props
 */
export default function FilterBar({ values, onChange }) {
  const [searchText, setSearchText] = useState(values.search);
  const [lastSearch, setLastSearch] = useState(values.search);

  // If the search filter changes from outside (e.g. "Clear filters" or the
  // browser's back button), show the new value in the box.
  if (values.search !== lastSearch) {
    setLastSearch(values.search);
    setSearchText(values.search);
  }

  useEffect(() => {
    if (searchText.trim() === values.search) return undefined;
    const timer = setTimeout(() => onChange({ search: searchText.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, values.search, onChange]);

  // The service box works the same way as the search box.
  const [serviceText, setServiceText] = useState(values.service);
  const [lastService, setLastService] = useState(values.service);

  if (values.service !== lastService) {
    setLastService(values.service);
    setServiceText(values.service);
  }

  useEffect(() => {
    if (serviceText.trim() === values.service) return undefined;
    const timer = setTimeout(() => onChange({ service: serviceText.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [serviceText, values.service, onChange]);

  return (
    <div className={styles.bar} role="search">
      <div className={`field ${styles.search}`}>
        <label className="field__label" htmlFor="filter-search">
          Search
        </label>
        <input
          id="filter-search"
          type="search"
          className="input"
          placeholder="Title, description or service"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="filter-service">
          Service
        </label>
        <input
          id="filter-service"
          type="text"
          className="input"
          placeholder="Affected service"
          value={serviceText}
          maxLength={60}
          onChange={(event) => setServiceText(event.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="filter-status">
          Status
        </label>
        <select
          id="filter-status"
          className="select"
          value={values.status}
          onChange={(event) => onChange({ status: event.target.value })}
        >
          <option value="">Any status</option>
          <option value="active">Active (not resolved)</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_META[status].label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="filter-severity">
          Severity
        </label>
        <select
          id="filter-severity"
          className="select"
          value={values.severity}
          onChange={(event) => onChange({ severity: event.target.value })}
        >
          <option value="">Any severity</option>
          {SEVERITIES.map((severity) => (
            <option key={severity} value={severity}>
              {SEVERITY_META[severity].code} · {SEVERITY_META[severity].label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="filter-sort">
          Sort
        </label>
        <select
          id="filter-sort"
          className="select"
          value={values.sort}
          onChange={(event) => onChange({ sort: event.target.value })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

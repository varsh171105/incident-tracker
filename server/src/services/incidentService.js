import {
  ACTIVE_STATUSES,
  SEVERITIES,
  SORT_OPTIONS,
  STATUSES,
  STATUS_TRANSITIONS,
  canTransition,
} from '../constants/incident.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

/**
 * Business logic for incidents. Controllers translate HTTP <-> plain values;
 * this module decides what is allowed and talks to MongoDB.
 */

const ANONYMOUS = 'Anonymous';

/** Fields a user may edit through updateIncident, with readable labels for the timeline. */
const EDITABLE_FIELDS = {
  title: 'Title',
  description: 'Description',
  severity: 'Severity',
  service: 'Service',
  assignee: 'Assignee',
};

/**
 * Lists incidents (without their timelines) using filters, sorting and pagination.
 *
 * @param {object} query validated query string (see listQuerySchema)
 * @returns {Promise<{ data: object[], pagination: object }>}
 */
export async function listIncidents({ status, severity, service, search, sort, page, limit }) {
  const filter = {};

  if (status === 'active') filter.status = { $in: ACTIVE_STATUSES };
  else if (status) filter.status = status;

  if (severity) filter.severity = severity;
  if (service) filter.service = new RegExp(`^${escapeRegex(service)}$`, 'i');

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { service: pattern }];
  }

  // Both queries run in parallel: one page of results + the total for pagination.
  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline')
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);

  return {
    data: incidents,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/** @throws {AppError} 404 when the incident does not exist */
export async function getIncidentById(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw AppError.notFound('Incident not found');
  return incident;
}

export async function createIncident(data) {
  return Incident.create({
    ...data,
    status: 'open',
    timeline: [
      {
        type: 'created',
        toStatus: 'open',
        author: data.reportedBy,
        message: `Incident reported with ${data.severity} severity`,
      },
    ],
  });
}

/**
 * Edits descriptive fields and records what changed on the timeline.
 * Fields whose value did not actually change are ignored.
 */
export async function updateIncident(id, { author, ...changes }) {
  const incident = await getIncidentById(id);
  const changeLog = [];

  for (const [field, value] of Object.entries(changes)) {
    const previous = incident[field] ?? null;
    if (previous === value) continue;

    incident[field] = value;
    changeLog.push(describeChange(field, previous, value));
  }

  if (changeLog.length === 0) return incident; // nothing to save

  incident.timeline.push({
    type: 'updated',
    author: author || ANONYMOUS,
    message: changeLog.join('; '),
  });
  return incident.save();
}

/**
 * Moves an incident through its workflow (see STATUS_TRANSITIONS).
 *
 * @throws {AppError} 409 if the transition is not allowed from the current status
 * @throws {AppError} 400 if resolving without a resolution note
 */
export async function changeStatus(id, { status, note, author }) {
  const incident = await getIncidentById(id);
  const from = incident.status;

  if (!canTransition(from, status)) {
    const allowed = STATUS_TRANSITIONS[from].join(', ');
    throw AppError.conflict(
      `Cannot change status from "${from}" to "${status}". Allowed next statuses: ${allowed}`,
    );
  }

  if (status === 'resolved') {
    // Also enforced by the request schema; repeated here so the rule holds
    // even if this function is called from somewhere else (e.g. a script).
    if (!note) {
      throw AppError.badRequest('A resolution note is required when resolving an incident', [
        { field: 'note', message: 'A resolution note is required when resolving an incident' },
      ]);
    }
    incident.resolvedAt = new Date();
    incident.resolutionNote = note;
  } else if (from === 'resolved') {
    // Re-opened: the previous resolution no longer applies.
    incident.resolvedAt = null;
    incident.resolutionNote = null;
  }

  incident.status = status;
  incident.timeline.push({
    type: 'status_change',
    fromStatus: from,
    toStatus: status,
    author: author || ANONYMOUS,
    message: note || undefined,
  });

  return incident.save();
}

export async function addComment(id, { message, author }) {
  const incident = await getIncidentById(id);
  incident.timeline.push({ type: 'comment', message, author: author || ANONYMOUS });
  return incident.save();
}

export async function deleteIncident(id) {
  const deleted = await Incident.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('Incident not found');
}

/**
 * Dashboard numbers, computed in a single aggregation round-trip:
 * counts per status, active incidents per severity and the mean time to
 * resolve (MTTR) for resolved incidents.
 */
export async function getStats() {
  const [result] = await Incident.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        activeBySeverity: [
          { $match: { status: { $in: ACTIVE_STATUSES } } },
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ],
        resolution: [
          { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
          {
            $group: {
              _id: null,
              avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
            },
          },
        ],
      },
    },
  ]);

  const byStatus = toCountMap(STATUSES, result.byStatus);
  const activeBySeverity = toCountMap(SEVERITIES, result.activeBySeverity);
  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const avgMs = result.resolution[0]?.avgMs;

  return {
    total,
    active: total - byStatus.resolved,
    resolved: byStatus.resolved,
    byStatus,
    activeBySeverity,
    meanTimeToResolveMinutes: avgMs == null ? null : Math.round(avgMs / 60000),
  };
}

/** Turns [{ _id: 'open', count: 2 }] into { open: 2, investigating: 0, ... }. */
function toCountMap(keys, groups) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0]));
  for (const { _id, count } of groups) counts[_id] = count;
  return counts;
}

function describeChange(field, previous, next) {
  const label = EDITABLE_FIELDS[field] ?? field;
  // Long text is summarised instead of copied into the timeline.
  if (field === 'description') return 'Description updated';
  if (next === null) return `${label} cleared`;
  if (previous === null) return `${label} set to "${next}"`;
  return `${label} changed from "${previous}" to "${next}"`;
}

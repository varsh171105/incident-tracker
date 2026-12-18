import mongoose from 'mongoose';
import { LIMITS, SEVERITIES, STATUSES, TIMELINE_TYPES } from '../constants/incident.js';

/**
 * Shapes how documents look in API responses: expose `id` (a string) instead
 * of Mongo's `_id`, and hide internal fields.
 */
const jsonOptions = {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    delete ret._id;
    delete ret.severityRank;
    return ret;
  },
};

/**
 * One entry in an incident's history: creation, a status change, a field
 * update or a comment. Stored inside the incident document (embedded),
 * because entries are always read together with their incident and never
 * on their own.
 */
const timelineEntrySchema = new mongoose.Schema(
  {
    type: { type: String, enum: TIMELINE_TYPES, required: true },
    message: { type: String, trim: true, maxlength: LIMITS.noteMax },
    fromStatus: { type: String, enum: STATUSES },
    toStatus: { type: String, enum: STATUSES },
    author: { type: String, trim: true, maxlength: LIMITS.personMax, default: 'System' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: jsonOptions,
  },
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: LIMITS.titleMin,
      maxlength: LIMITS.titleMax,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: LIMITS.descriptionMin,
      maxlength: LIMITS.descriptionMax,
    },
    severity: { type: String, enum: SEVERITIES, required: [true, 'Severity is required'] },
    // Numeric copy of `severity` (0 = critical) so MongoDB can sort by urgency.
    // Kept in sync by the pre-validate hook below; never set it directly.
    severityRank: { type: Number, min: 0, max: SEVERITIES.length - 1 },
    status: { type: String, enum: STATUSES, default: 'open' },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      maxlength: LIMITS.serviceMax,
    },
    reportedBy: {
      type: String,
      required: [true, 'Reporter is required'],
      trim: true,
      maxlength: LIMITS.personMax,
    },
    assignee: { type: String, trim: true, maxlength: LIMITS.personMax, default: null },
    resolutionNote: { type: String, trim: true, maxlength: LIMITS.noteMax, default: null },
    resolvedAt: { type: Date, default: null },
    timeline: { type: [timelineEntrySchema], default: [] },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
    toJSON: jsonOptions,
  },
);

// Indexes for the queries the app actually runs: the incident list is
// filtered by status/severity and sorted by date or severity.
incidentSchema.index({ status: 1, createdAt: -1 });
incidentSchema.index({ severityRank: 1, createdAt: -1 });

incidentSchema.pre('validate', function syncSeverityRank() {
  const rank = SEVERITIES.indexOf(this.severity);
  // An unknown severity is reported by the enum validator; don't add a second error.
  if (rank !== -1) this.severityRank = rank;
});

export const Incident = mongoose.model('Incident', incidentSchema);

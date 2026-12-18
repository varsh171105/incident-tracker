import { canTransition } from '../src/constants/incident.js';
import { Incident } from '../src/models/Incident.js';

/**
 * Realistic sample incidents for demos and manual testing.
 * Each incident has a list of events (minutes ago) that is replayed to build
 * its timeline, so the history, status and resolution time are consistent.
 */
const SAMPLE_INCIDENTS = [
  {
    title: 'Checkout API returning 502 errors',
    description:
      'Customers cannot complete payments. The /checkout endpoint returns 502 Bad Gateway for roughly 40% of requests since 14:05. Started right after release 2.14.0 of payments-api.',
    severity: 'critical',
    service: 'payments-api',
    reportedBy: 'Priya Nair',
    assignee: 'Arjun Mehta',
    createdMinutesAgo: 95,
    events: [
      {
        at: 85,
        status: 'investigating',
        author: 'Arjun Mehta',
        note: 'Paged payments on-call. Error rate is 38% and climbing.',
      },
      {
        at: 70,
        comment: 'Gateway logs show upstream timeouts to the payments database.',
        author: 'Arjun Mehta',
      },
      {
        at: 50,
        status: 'identified',
        author: 'Arjun Mehta',
        note: 'DB connection pool size was reduced from 50 to 5 in the 2.14.0 config. Rolling back.',
      },
    ],
  },
  {
    title: 'SSO login fails after IdP certificate rotation',
    description:
      'Users signing in through company SSO get "Invalid SAML response". Password logins still work. Our identity provider rotated its signing certificate this morning.',
    severity: 'high',
    service: 'auth-service',
    reportedBy: 'Rahul Verma',
    assignee: 'Sneha Iyer',
    createdMinutesAgo: 180,
    events: [
      {
        at: 160,
        status: 'investigating',
        author: 'Sneha Iyer',
        note: 'Reproduced with a test tenant.',
      },
      {
        at: 120,
        comment:
          'New certificate fingerprint is not in our trusted list yet. Waiting on security team approval.',
        author: 'Sneha Iyer',
      },
    ],
  },
  {
    title: 'Order confirmation emails delayed by 30+ minutes',
    description:
      'The notifications queue backlog grew to 120k messages. Order confirmation emails arrive 30-45 minutes late. No emails have been lost.',
    severity: 'medium',
    service: 'notifications-worker',
    reportedBy: 'Kavya Rao',
    assignee: 'Vikram Shah',
    createdMinutesAgo: 300,
    events: [
      { at: 290, status: 'investigating', author: 'Vikram Shah' },
      {
        at: 240,
        status: 'identified',
        author: 'Vikram Shah',
        note: 'Only 2 of 8 worker pods were running after the node pool upgrade.',
      },
      {
        at: 200,
        status: 'monitoring',
        author: 'Vikram Shah',
        note: 'Scaled workers back to 8. Backlog draining at ~3k messages/min.',
      },
    ],
  },
  {
    title: 'Dashboard charts do not render in Safari 17',
    description:
      'The analytics dashboard shows empty chart areas in Safari 17. Chrome and Firefox work. The console shows "ResizeObserver loop completed with undelivered notifications".',
    severity: 'low',
    service: 'web-frontend',
    reportedBy: 'Ananya Gupta',
    assignee: null,
    createdMinutesAgo: 1440,
    events: [],
  },
  {
    title: 'Nightly billing job created duplicate invoice numbers',
    description:
      'The 02:00 billing run generated 37 invoices with duplicate numbers because two job instances ran in parallel. Customers have not been emailed yet.',
    severity: 'high',
    service: 'billing-cron',
    reportedBy: 'Deepak Kumar',
    assignee: 'Meera Pillai',
    createdMinutesAgo: 2880,
    events: [
      { at: 2860, status: 'investigating', author: 'Meera Pillai' },
      {
        at: 2800,
        status: 'identified',
        author: 'Meera Pillai',
        note: 'Scheduler retried the job while the first run was still active. No distributed lock.',
      },
      {
        at: 2700,
        status: 'resolved',
        author: 'Meera Pillai',
        note: 'Voided duplicates, re-issued 37 invoices and added a lock so only one billing run can execute at a time.',
      },
    ],
  },
  {
    title: 'Search results missing newly added products',
    description:
      'Products created in the last 6 hours do not appear in storefront search. The indexing consumer stopped committing offsets after a broker failover.',
    severity: 'medium',
    service: 'search-service',
    reportedBy: 'Ishaan Reddy',
    assignee: 'Arjun Mehta',
    createdMinutesAgo: 4320,
    events: [
      { at: 4300, status: 'investigating', author: 'Arjun Mehta' },
      {
        at: 4200,
        status: 'resolved',
        author: 'Arjun Mehta',
        note: 'Restarted the indexing consumer and re-indexed the last 24 hours of product changes.',
      },
    ],
  },
  {
    title: 'Integration tests time out randomly in CI',
    description:
      'About 1 in 5 pipeline runs fails in the integration test stage with a 10-minute timeout. Re-running usually passes. Slows down every merge.',
    severity: 'low',
    service: 'ci-pipeline',
    reportedBy: 'Nikhil Joshi',
    assignee: null,
    createdMinutesAgo: 600,
    events: [],
  },
  {
    title: 'Elevated 5xx rate on mobile API after release 3.2',
    description:
      'Mobile API 5xx rate jumped from 0.1% to 6% after release 3.2. Affects the order history screen on Android and iOS.',
    severity: 'critical',
    service: 'mobile-api',
    reportedBy: 'Sneha Iyer',
    assignee: 'Vikram Shah',
    createdMinutesAgo: 7200,
    events: [
      { at: 7195, status: 'investigating', author: 'Vikram Shah' },
      {
        at: 7180,
        status: 'identified',
        author: 'Vikram Shah',
        note: 'N+1 query in the new order history endpoint overloads the read replica.',
      },
      {
        at: 7170,
        status: 'monitoring',
        author: 'Vikram Shah',
        note: 'Rolled back to 3.1.4. Error rate back to normal.',
      },
      {
        at: 7155,
        status: 'resolved',
        author: 'Vikram Shah',
        note: 'Rollback confirmed stable for 15 minutes. Fix tracked for release 3.2.1.',
      },
    ],
  },
  {
    title: 'Logging cluster disk usage at 92%',
    description:
      'Disk usage on the logging cluster nodes reached 92%. At the current rate the cluster will stop accepting logs in about 6 hours.',
    severity: 'high',
    service: 'log-cluster',
    reportedBy: 'Monitoring bot',
    assignee: 'Meera Pillai',
    createdMinutesAgo: 140,
    events: [
      {
        at: 130,
        status: 'investigating',
        author: 'Meera Pillai',
        note: "Debug-level logging was left on in two services after last week's incident.",
      },
    ],
  },
  {
    title: 'Password reset links expire immediately',
    description:
      'Users report that password reset links say "expired" as soon as they are opened. Token TTL appears to be 0 seconds in production.',
    severity: 'high',
    service: 'auth-service',
    reportedBy: 'Support team',
    assignee: 'Sneha Iyer',
    createdMinutesAgo: 10080,
    events: [
      { at: 10060, status: 'investigating', author: 'Sneha Iyer' },
      {
        at: 10020,
        status: 'identified',
        author: 'Sneha Iyer',
        note: 'RESET_TOKEN_TTL env var was renamed in code but not in the production config.',
      },
      {
        at: 9960,
        status: 'resolved',
        author: 'Sneha Iyer',
        note: 'Set the correct variable in production and added a startup check for missing config.',
      },
    ],
  },
  {
    title: 'CDN serving stale JavaScript bundle after deploy',
    description:
      'After the 11:30 deploy some users still get the previous JavaScript bundle, which calls an API route that no longer exists.',
    severity: 'medium',
    service: 'cdn',
    reportedBy: 'Ananya Gupta',
    assignee: 'Nikhil Joshi',
    createdMinutesAgo: 5760,
    events: [
      { at: 5750, status: 'investigating', author: 'Nikhil Joshi' },
      {
        at: 5700,
        status: 'resolved',
        author: 'Nikhil Joshi',
        note: 'Purged the CDN cache and switched bundles to content-hashed file names.',
      },
    ],
  },
  {
    title: 'Webhook retries flooding a partner endpoint',
    description:
      'A partner endpoint returned 500s and our webhook dispatcher retried without backoff, sending ~200 requests per second to the partner.',
    severity: 'medium',
    service: 'integrations',
    reportedBy: 'Rahul Verma',
    assignee: 'Ishaan Reddy',
    createdMinutesAgo: 420,
    events: [
      { at: 410, status: 'investigating', author: 'Ishaan Reddy' },
      {
        at: 380,
        status: 'monitoring',
        author: 'Ishaan Reddy',
        note: 'Paused deliveries to this partner and enabled exponential backoff.',
      },
    ],
  },
];

const minutesAgo = (minutes, now) => new Date(now - minutes * 60_000);

/** Replays a sample's events into a full incident document. */
function buildIncident({ createdMinutesAgo, events, ...fields }, now) {
  const createdAt = minutesAgo(createdMinutesAgo, now);
  const incident = {
    ...fields,
    status: 'open',
    resolvedAt: null,
    resolutionNote: null,
    createdAt,
    updatedAt: createdAt,
    timeline: [
      {
        type: 'created',
        toStatus: 'open',
        author: fields.reportedBy,
        message: `Incident reported with ${fields.severity} severity`,
        createdAt,
      },
    ],
  };

  for (const event of events) {
    const at = minutesAgo(event.at, now);
    if (event.comment) {
      incident.timeline.push({
        type: 'comment',
        message: event.comment,
        author: event.author,
        createdAt: at,
      });
    } else {
      if (!canTransition(incident.status, event.status)) {
        throw new Error(
          `Bad sample data: ${incident.status} -> ${event.status} in "${fields.title}"`,
        );
      }
      incident.timeline.push({
        type: 'status_change',
        fromStatus: incident.status,
        toStatus: event.status,
        author: event.author,
        message: event.note,
        createdAt: at,
      });
      incident.status = event.status;
      if (event.status === 'resolved') {
        incident.resolvedAt = at;
        incident.resolutionNote = event.note;
      }
    }
    incident.updatedAt = at;
  }

  return incident;
}

/**
 * Replaces all incidents with the sample data.
 * @returns {Promise<number>} number of incidents inserted
 */
export async function seedDatabase() {
  const now = Date.now();
  await Incident.deleteMany({});
  for (const sample of SAMPLE_INCIDENTS) {
    // timestamps: false keeps our historical createdAt/updatedAt values.
    await new Incident(buildIncident(sample, now)).save({ timestamps: false });
  }
  return SAMPLE_INCIDENTS.length;
}

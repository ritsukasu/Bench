import { createId } from './id';

const minutesAgo = (minutes) => Date.now() - minutes * 60_000;

export function createSeedNotes() {
  return [
    {
      id: createId(),
      pinned: true,
      createdAt: minutesAgo(60 * 24 * 6),
      updatedAt: minutesAgo(3),
      body: `# Welcome to Bench

Bench keeps your everyday dev utilities in one quiet tab. Everything lives in this browser — nothing leaves your machine.

## Get around fast
- **Ctrl/⌘ K** opens the command palette — jump anywhere, create notes, run actions
- **N** starts a new note when you're not typing
- **1–5** switch tools · **Esc** closes anything

## This scratchpad
- [x] Autosaves as you type
- [x] Markdown with a live preview (**Ctrl/⌘ E**)
- [ ] Pin the notes you live in, export any note as \`.md\`

> Tip: back up everything from **Settings → Backup** before switching browsers.`,
    },
    {
      id: createId(),
      pinned: true,
      createdAt: minutesAgo(60 * 26),
      updatedAt: minutesAgo(42),
      body: `# Sprint 14 — payments API migration

**Goal:** move checkout from \`/v1/charges\` to \`/v2/payment-intents\` without a dual-write window.

## Open questions
1. Do webhooks need idempotency keys on retries? → *yes*, reuse \`Idempotency-Key\`
2. Who owns the refund backfill script?
3. Can we drop the \`legacy_status\` column after cutover?

## Rollout
- [x] Feature flag \`payments.v2\` behind 5% of traffic
- [x] Dashboards for p95 latency + decline rate
- [ ] Ramp to 50% Thursday if error rate < 0.2%
- [ ] Remove v1 client after two clean weeks

\`\`\`sql
SELECT status, count(*) FROM payment_intents
WHERE created_at > now() - interval '1 hour'
GROUP BY status;
\`\`\``,
    },
    {
      id: createId(),
      pinned: false,
      createdAt: minutesAgo(60 * 50),
      updatedAt: minutesAgo(60 * 20),
      body: `# System design interview prep

Practice prompts, timeboxed to 45 minutes each.

- **URL shortener** — base62 ids, read-heavy cache, 301 vs 302
- **Rate limiter** — token bucket vs sliding window log, Redis \`INCR\` + \`EXPIRE\`
- **News feed** — fan-out on write for most users, fan-out on read for celebrities

Framework: *requirements → estimates → API → data model → high-level design → bottlenecks*.`,
    },
    {
      id: createId(),
      pinned: false,
      createdAt: minutesAgo(60 * 24 * 3),
      updatedAt: minutesAgo(60 * 24 * 2),
      body: `# Reading list

- [Designing Data-Intensive Applications](https://dataintensive.net) — ch. 5 & 7 again
- [The Twelve-Factor App](https://12factor.net)
- [web.dev — Learn Accessibility](https://web.dev/learn/accessibility)
- ~~Clean Code~~ finished, notes in Notion`,
    },
  ];
}

export function createSeedSnippets() {
  return [
    {
      id: createId(),
      title: 'Debounce with cancel',
      language: 'javascript',
      tags: ['utils', 'react', 'perf'],
      createdAt: minutesAgo(60 * 24 * 5),
      updatedAt: minutesAgo(60 * 3),
      code: `export function debounce(fn, wait = 250) {
  let timer = null;

  function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  }

  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

// const search = debounce((q) => fetchResults(q), 300);`,
    },
    {
      id: createId(),
      title: 'Fetch with timeout',
      language: 'javascript',
      tags: ['http', 'async'],
      createdAt: minutesAgo(60 * 24 * 4),
      updatedAt: minutesAgo(60 * 9),
      code: `export async function fetchWithTimeout(url, { timeout = 8000, ...options } = {}) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
    return await response.json();
  } finally {
    clearTimeout(id);
  }
}`,
    },
    {
      id: createId(),
      title: 'Retry decorator with backoff',
      language: 'python',
      tags: ['resilience', 'http'],
      createdAt: minutesAgo(60 * 24 * 4),
      updatedAt: minutesAgo(60 * 26),
      code: `import functools
import random
import time


def retry(times: int = 3, base_delay: float = 0.5, exceptions=(Exception,)):
    """Retry a function with exponential backoff and jitter."""
    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except exceptions:
                    if attempt == times:
                        raise
                    time.sleep(base_delay * 2 ** (attempt - 1) + random.random() / 10)
        return wrapper
    return decorator`,
    },
    {
      id: createId(),
      title: 'Group orders by customer (LINQ)',
      language: 'csharp',
      tags: ['linq', 'dotnet'],
      createdAt: minutesAgo(60 * 24 * 3),
      updatedAt: minutesAgo(60 * 30),
      code: `public record Order(int Id, string CustomerId, decimal Total, DateTime PlacedAt);

var topCustomers = orders
    .Where(o => o.PlacedAt >= DateTime.UtcNow.AddDays(-30))
    .GroupBy(o => o.CustomerId)
    .Select(g => new { CustomerId = g.Key, Spent = g.Sum(o => o.Total), Orders = g.Count() })
    .OrderByDescending(x => x.Spent)
    .Take(10)
    .ToList();`,
    },
    {
      id: createId(),
      title: 'Top N per group',
      language: 'sql',
      tags: ['postgres', 'window-functions'],
      createdAt: minutesAgo(60 * 24 * 2),
      updatedAt: minutesAgo(60 * 5),
      code: `-- Latest 3 orders for every customer
WITH ranked AS (
  SELECT
    o.*,
    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY placed_at DESC) AS rn
  FROM orders o
)
SELECT id, customer_id, total, placed_at
FROM ranked
WHERE rn <= 3
ORDER BY customer_id, placed_at DESC;`,
    },
    {
      id: createId(),
      title: 'Accessible skip link',
      language: 'html',
      tags: ['a11y', 'layout'],
      createdAt: minutesAgo(60 * 24),
      updatedAt: minutesAgo(60 * 8),
      code: `<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <nav aria-label="Primary">…</nav>
  <main id="main" tabindex="-1">
    <h1>Dashboard</h1>
  </main>
</body>`,
    },
    {
      id: createId(),
      title: 'Visually hidden + focus ring',
      language: 'css',
      tags: ['a11y', 'utils'],
      createdAt: minutesAgo(60 * 20),
      updatedAt: minutesAgo(60 * 2),
      code: `.visually-hidden:not(:focus):not(:active) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

:focus-visible {
  outline: 2px solid #6ee7b7;
  outline-offset: 2px;
}`,
    },
  ];
}

---
title: Registry
order: 21
audience: private
---

# Registry

The global registry location is `process.env.DIFFBOOK_HOME ?? ~/.diffbook`. Its `registry.json` schema is versioned and stores a map of descriptors:

```json
{
  "version": 1,
  "books": {
    "team-handbook": {
      "slug": "team-handbook",
      "title": "Team Handbook",
      "source": { "type": "local", "root": "/absolute/path/to/handbook" },
      "registeredAt": "2026-08-04T00:00:00.000Z",
      "lastOpenedAt": "2026-08-04T00:00:00.000Z"
    }
  }
}
```

Writes create the home directory when necessary and atomically replace the JSON file. The registry contains no page bodies, copied local documentation, clone, checkout, credential, or content cache.

Only the persistent `up` catalog reads this registry to discover books. `dev` may refresh a local descriptor for later discovery, but does not require a readable registry to serve the current project. `preview` and `export` do not use it at all.

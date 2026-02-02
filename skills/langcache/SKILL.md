---
name: langcache
description: This skill should be used when the user asks to "enable semantic caching", "cache LLM responses", "reduce API costs", "speed up AI responses", "configure LangCache", "check the cache", or mentions Redis LangCache, semantic similarity caching, or LLM response caching. Provides integration with Redis LangCache managed service for semantic caching of prompts and responses.
version: 1.0.0
tools: Read, Bash, WebFetch
---

# Redis LangCache Semantic Caching

Integrate [Redis LangCache](https://redis.io/langcache/) for semantic caching of LLM prompts and responses. Reduces costs and latency by returning cached results for semantically similar queries.

## Prerequisites

Set credentials in environment or `~/.claude/settings.local.json`:

```bash
export LANGCACHE_HOST=your-instance.redis.cloud
export LANGCACHE_CACHE_ID=your-cache-id
export LANGCACHE_API_KEY=your-api-key
```

## Quick Reference

| Operation | Command |
|-----------|---------|
| Search cache | `./scripts/langcache.sh search "query"` |
| Store response | `./scripts/langcache.sh store "prompt" "response"` |
| Check if blocked | `./scripts/langcache.sh check "text"` |
| Delete entry | `./scripts/langcache.sh delete --id <id>` |
| Flush cache | `./scripts/langcache.sh flush` |

## Default Caching Policy

This policy is **enforced automatically** by the CLI and integration code.

### CACHEABLE (white-list)

| Category | Examples | Threshold |
|----------|----------|-----------|
| Factual Q&A | "What is X?", "How does Y work?" | 0.90 |
| Definitions / docs | API docs, command help | 0.90 |
| Command explanations | "What does `git rebase` do?" | 0.92 |
| Reply templates | "polite no", "follow-up", "intro" | 0.88 |
| Style transforms | "make this warmer/shorter" | 0.85 |

### NEVER CACHE (hard blocks)

| Category | Patterns | Reason |
|----------|----------|--------|
| **Temporal** | today, tomorrow, deadline, ETA, "in 20 min" | Stale immediately |
| **Credentials** | API keys, passwords, tokens, OTP/2FA | Security |
| **Identifiers** | emails, phones, account IDs, UUIDs | Privacy/PII |
| **Personal** | "my wife said", relationships, private chats | Privacy |

## Core Operations

### Search for Cached Response

Before calling an LLM, check for semantically similar cached response:

```bash
# Basic search
./scripts/langcache.sh search "What is semantic caching?"

# With similarity threshold (0.0-1.0, higher = stricter)
./scripts/langcache.sh search "What is semantic caching?" --threshold 0.95

# With attribute filtering
./scripts/langcache.sh search "query" --attr "model=gpt-5"
```

**Response (hit):**
```json
{"hit": true, "response": "...", "similarity": 0.94, "entryId": "abc123"}
```

**Response (miss):**
```json
{"hit": false}
```

**Response (blocked):**
```json
{"hit": false, "blocked": true, "reason": "temporal_info"}
```

### Store New Response

After LLM call, cache for future use:

```bash
# Basic store
./scripts/langcache.sh store "What is Redis?" "Redis is an in-memory data store..."

# With attributes for organization/filtering
./scripts/langcache.sh store "prompt" "response" --attr "model=gpt-5" --attr "category=factual"
```

### Check Policy Compliance

Test if content would be blocked:

```bash
./scripts/langcache.sh check "What's on my calendar today?"
# Output: BLOCKED: temporal_info

./scripts/langcache.sh check "What is Redis?"
# Output: ALLOWED: Content can be cached
```

### Delete Entries

```bash
# By ID
./scripts/langcache.sh delete --id "abc123"

# By attributes (bulk)
./scripts/langcache.sh delete --attr "model=gpt-4"
```

### Flush Cache

```bash
./scripts/langcache.sh flush  # Interactive confirmation
```

## Integration Pattern

Recommended cache-aside pattern for agent workflows:

```
1. Receive user prompt
2. Check policy: is it cacheable?
   - If blocked → skip cache, call LLM
3. Search LangCache for similar cached response
   - If hit (similarity ≥ threshold) → return cached
4. Call LLM API
5. Store prompt + response in LangCache
6. Return response
```

## Search Strategies

| Strategy | Description |
|----------|-------------|
| `semantic` (default) | Vector similarity matching |
| `exact` | Case-insensitive exact match |
| `exact,semantic` | Try exact first, fall back to semantic |

```bash
./scripts/langcache.sh search "query" --strategy "exact,semantic"
```

## Attributes for Cache Partitioning

Use attributes to organize and filter cache entries:

| Attribute | Purpose |
|-----------|---------|
| `model` | Separate caches per LLM model |
| `category` | `factual`, `template`, `style`, `command` |
| `version` | Invalidate when prompts change |
| `user_id` | Per-user isolation (if needed) |

## References

- [API Reference](references/api-reference.md) - Complete REST API documentation
- [Best Practices](references/best-practices.md) - Optimization techniques

## Examples

- [examples/basic-caching.sh](examples/basic-caching.sh) - Shell workflow
- [examples/agent-integration.py](examples/agent-integration.py) - Python pattern with policy enforcement

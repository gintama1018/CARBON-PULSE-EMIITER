---
name: CarbonPulse auth pattern
description: How user authentication and ID propagation works in CarbonPulse
---

No Firebase in backend. Auth flow:

1. Frontend calls POST /auth/verify-token with email (no real firebase token needed — email upsert)
2. Backend upserts user in DB, returns full User object
3. Frontend stores User in localStorage (key: "carbonpulse_user") AND React context (AuthProvider in lib/auth.tsx)
4. `setUserId(user.id)` called via useEffect in UserIdSync component in App.tsx
5. `setUserId` stores in module var in `lib/api-client-react/src/custom-fetch.ts`
6. Every subsequent API request automatically gets `x-user-id: <id>` header injected
7. Backend reads `req.headers["x-user-id"]` for authorization

**Why:** Simpler than full JWT/session — avoids Firebase dependency on the backend while still having user identity.

**How to apply:** If adding new protected routes, always check `req.headers["x-user-id"]` and return 401 if missing. The setUserId export is in `@workspace/api-client-react` index.ts.

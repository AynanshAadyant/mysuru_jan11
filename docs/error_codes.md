# Standard Error Codes & Handling — `mysuru-jan11`

All API error responses follow the canonical envelope defined in [api_contract.md](api_contract.md):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary.",
    "fieldErrors": {
      "linkedin_url": "Must be a valid https://linkedin.com URL"
    }
  }
}
```

(`fieldErrors` is optional and included on `400 VALIDATION_ERROR`.)

## Standard Error Codes

| HTTP Status | `error.code` | When Returned | Frontend Behavior |
| :--- | :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Invalid Zod payload, bad query params, or self-friend attempt (`user_id === friendId`) | Highlight invalid fields in `OnboardingModal` or show inline toast |
| `401` | `UNAUTHORIZED` | Missing, expired, or invalid `mysuru_sid` cookie on protected routes (`/api/me`, `PATCH`, `POST/DELETE /api/friends`, `POST /api/updates`) | On `+ Add Friend`, open `OnboardingModal`; otherwise prompt onboarding |
| `404` | `NOT_FOUND` | Target `friendId` or resource does not exist | Show non-blocking toast and refresh feed |
| `409` | `CONFLICT` | Friend relationship already exists (`POST /api/friends/:friendId`) | Sync local state to `is_friend: true` |
| `429` | `RATE_LIMITED` | Per-IP rate limit exceeded or honeypot triggered | Show cooldown toast (*"Too many requests, please wait a moment."*) |
| `500` | `INTERNAL_ERROR` | Unexpected server/DB failure (never leaks stack traces or SQL) | Roll back optimistic UI and show retry toast |

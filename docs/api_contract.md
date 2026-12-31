# API Contract — `mysuru-jan11`

Binding source of truth for **Frontend**, **Backend**, and **Unit/Integration Testing** agents. All frontend requests use `credentials: 'include'`.

## Endpoints

| Method | Path | Auth Cookie | Success | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/me` | Required | `200` | `401` |
| `GET` | `/api/travelers` | Optional | `200` | `400` |
| `POST` | `/api/travelers` | Optional (`409` if already active) | `201` (+ `Set-Cookie: mysuru_sid`) | `400`, `409`, `429` |
| `PATCH` | `/api/travelers/me` | Required | `200` | `400`, `401` |
| `DELETE` | `/api/travelers/me` | Required | `200` (clears `mysuru_sid`) | `401` |
| `POST` | `/api/friends/:friendId` | Required | `201` | `400`, `401`, `404`, `409` |
| `DELETE` | `/api/friends/:friendId` | Required | `200` | `401`, `404` |
| `GET` | `/api/updates` | Optional | `200` | — |
| `POST` | `/api/updates` | Required | `201` | `400`, `401`, `429` |

## Shared Error Shape
```json
{ "error": { "code": "UNAUTHORIZED", "message": "Valid mysuru_sid cookie required." } }
```

## `POST /api/travelers` Request

```json
{
  "name": "Aynansh Aadyant",
  "college": "MAIT",
  "origin_city": "Delhi / NCR",
  "avatar_emoji": "🧑💻",
  "role": "SE",
  "mode": "TRAIN",
  "transport_ref": "12782 Swarna Jayanti",
  "boarding_at": "2027-01-09T05:10:00+05:30",
  "arrival_city": "MYS",
  "arrival_at": "2027-01-11T02:30:00+05:30",
  "campus_eta": "2027-01-11T07:00:00+05:30",
  "status": "PLANNING",
  "location_note": "Booking tickets from NZM",
  "contacts": {
    "phone": null,
    "email": null,
    "linkedin_url": "https://linkedin.com/in/example",
    "instagram_handle": null,
    "telegram_handle": "@aynansh"
  },
  "initial_friend_id": "optional-uuid-from-add-friend-click",
  "honeypot": ""
}
```

## `GET /api/travelers` Query Parameters & Response

* Query params: `?origin=Delhi&college=MAIT&status=IN_TRANSIT&q=12782&limit=10&offset=0`
  * **Pagination:** Default `limit=10`, `offset=0` for the initial hovering tray. Expanded views (Mobile `DirectoryDrawer` and PC full-height left panel) paginate with `limit=20` and incrementing `offset` (`0, 20, 40, ...`). Maximum `limit` per request is `50`.
* Response (`200`):

```json
{
  "items": [
    {
      "id": "uuid",
      "name": "Aynansh Aadyant",
      "college": "MAIT",
      "origin_city": "Delhi / NCR",
      "origin_lat": 28.6139,
      "origin_lng": 77.209,
      "avatar_emoji": "🧑💻",
      "role": "SE",
      "mode": "TRAIN",
      "transport_ref": "12782 Swarna Jayanti",
      "boarding_at": "2027-01-09T05:10:00+05:30",
      "arrival_city": "MYS",
      "arrival_at": "2027-01-11T02:30:00+05:30",
      "campus_eta": "2027-01-11T07:00:00+05:30",
      "status": "IN_TRANSIT",
      "progress": 42,
      "location_note": "Crossing Bhopal soon",
      "free_to_meet": false,
      "status_updated_at": "2027-01-09T18:00:00Z",
      "contacts": {
        "phone": null,
        "email": null,
        "linkedin_url": "https://linkedin.com/in/example",
        "instagram_handle": null,
        "telegram_handle": "@aynansh"
      },
      "is_friend": true
    }
  ],
  "total": 42,
  "limit": 10,
  "offset": 0,
  "has_more": true
}
```

## `GET /api/me` Response (`200`)

Returns the authenticated user's full card object (same shape as an item above without `is_friend`) plus `"friend_ids": ["uuid-1", "uuid-2"]`.

## `PATCH /api/travelers/me`

Partial update payload accepting optional subsets of `profile`, `timeline`, `live_state`, and `contacts`. Backend routes each subset only to its corresponding table.

## `DELETE /api/travelers/me`

Deletes the authenticated traveler's status, journey, and associated records, and clears the `mysuru_sid` cookie. Returns `200`: `{ "ok": true }`.

## `POST /api/friends/:friendId` & `DELETE /api/friends/:friendId`

* `POST` returns `201`: `{ "friend_id": "uuid", "is_friend": true }` (returns `400` on self-friend, `404` if target user does not exist, `409` if already added).
* `DELETE` returns `200`: `{ "friend_id": "uuid", "is_friend": false }`.

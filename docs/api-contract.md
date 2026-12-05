# BriefReady API Contract

## Status

| Endpoint | Status |
|---|---|
| `GET /health` | Implemented in Milestone 1 |
| `POST /api/v1/analyze` | Implemented in backend (Milestone 2). Frontend integration completed in Milestone 3. |
| `POST /api/v1/scope-changes` | Implemented in backend and frontend (Scope Change Radar). |

## GET /health

Response `200 OK`:

```json
{
  "status": "ok",
  "service": "briefready-api"
}
```

## POST /api/v1/analyze (planned)

### Request

```json
{
  "request_text": "Build a modern website quickly, budget limited."
}
```

- `request_text`: required, not blank, maximum 10,000 characters.

### Response (planned example)

```json
{
  "confirmed": [
    {
      "id": "C1",
      "field": "project_type",
      "requirement": "The client wants a website.",
      "evidence_quote": "Build a modern website"
    }
  ],
  "unclear": [
    {
      "id": "U1",
      "field": "design_style",
      "original_phrase": "modern",
      "explanation": "The request does not define what 'modern' means.",
      "evidence_quote": "modern"
    },
    {
      "id": "U2",
      "field": "timeline",
      "original_phrase": "quickly",
      "explanation": "No deadline or delivery date is given.",
      "evidence_quote": "quickly"
    }
  ],
  "missing": [
    {
      "id": "M1",
      "field": "launch_deadline",
      "label": "Launch deadline",
      "status": "not_stated"
    }
  ],
  "brief": [
    {
      "title": "Scope",
      "requirement_ids": ["C1"]
    }
  ],
  "checklist": [
    {
      "id": "K1",
      "text": "Confirm the website deliverable.",
      "requirement_id": "C1"
    }
  ],
  "questions": [
    {
      "id": "Q1",
      "text": "What launch date do you need?",
      "priority": "high",
      "linked_item_ids": ["M1"]
    }
  ],
  "warnings": []
}
```

## Rules

1. **Confirmed** items must have an `evidence_quote`.
2. **Unclear** items must have an `original_phrase`, an `explanation`, and an `evidence_quote`.
3. **Missing** items must have `status: "not_stated"` and must not have a quotation.
4. `brief` and `checklist` may reference only Confirmed item IDs.
5. Each question must link to at least one Unclear or Missing item.
6. Item IDs must be unique across `confirmed`, `unclear`, and `missing`.
7. Milestone 2 will verify every quotation against the original request on the backend.

## Errors

Errors use a safe, non-technical message and never include the submitted text, secrets, or stack traces.

| Status | Response | Meaning |
|---|---|---|
| `413` | `{"detail": "Request is too large."}` | Body over 64 KiB |
| `422` | `{"detail": "Invalid request. request_text must be non-blank and at most 10,000 characters."}` | Invalid or blank `request_text` |
| `429` | `{"detail": "Too many analysis requests. Please wait and try again."}` (with `Retry-After`) | Per-client limit reached |
| `502` | `{"detail": "The AI response could not be validated. Please try again."}` | Invalid model output |
| `503` | `{"detail": "AI analysis is not configured on the server."}` / `"The AI service is unavailable. Please try again later."` | Missing key or model unavailable |

### `POST /api/v1/scope-changes`

Compares one original request with one follow-up. Every returned quotation is
verified against its named source. Findings are candidates for human review,
not approved requirements.

Request:
`{"original_request":"...", "follow_up":"..."}`

Response:
`{"findings":[...], "warnings":[...]}`

Possible finding kinds: `potential_new_request`, `possible_conflict`, `unclear`.

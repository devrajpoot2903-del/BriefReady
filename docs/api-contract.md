# BriefReady API Contract

## Status

| Endpoint | Status |
|---|---|
| `GET /health` | Implemented in Milestone 1 |
| `POST /api/v1/analyze` | Implemented in backend (Milestone 2). Frontend integration completed in Milestone 3. |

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

## Errors (to be finalised in Milestone 2)

Errors will use a safe, non-technical message and will never include the submitted text, secrets, or stack traces.

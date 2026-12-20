# API Conventions

- **Global Prefix**: All endpoints are served under `/api`.
- **Swagger / OpenAPI**: Available at `/api/docs`.
- **Response Envelope**: Successful responses are wrapped in `{ success: true, data, timestamp }`. Errors are wrapped in `{ success: false, error: { code, message, details? }, timestamp }`.
- **Health Check**: `GET /api/health` verifies API availability and MySQL database connectivity.

# API endpoint discovery (source hints)

| Method | Path | File | Validation | Auth check | Rate limit | Risk |
|---|---|---|---|---|---|---|
| GET | * | server.ts | NO | none found | NO |  |
| GET | /health | src/server/api.ts | yes | yes | NO |  |
| POST | /whitelist | src/server/api.ts | yes | yes | NO |  |
| GET | /admin/status | src/server/api.ts | yes | yes | NO |  |
| POST | /admin/setup | src/server/api.ts | yes | yes | NO |  |
| POST | /admin/login | src/server/api.ts | yes | yes | NO |  |
| POST | /admin/logout | src/server/api.ts | yes | yes | NO |  |
| GET | /admin/me | src/server/api.ts | yes | yes | NO |  |
| POST | /admin/password | src/server/api.ts | yes | yes | NO |  |
| GET | /admin/dashboard | src/server/api.ts | yes | yes | NO |  |
| GET | /admin/clients | src/server/api.ts | yes | yes | NO |  |
| PATCH | /admin/clients/:id | src/server/api.ts | yes | yes | NO |  |
| DELETE | /admin/clients/:id | src/server/api.ts | yes | yes | NO |  |
| GET | /admin/webhook | src/server/api.ts | yes | yes | NO |  |
| PUT | /admin/webhook | src/server/api.ts | yes | yes | NO |  |
| POST | /admin/webhook/test | src/server/api.ts | yes | yes | NO |  |
| POST | /admin/clients/:id/email | src/server/api.ts | yes | yes | NO |  |

Endpoints: 17 · write endpoints with gaps: 0

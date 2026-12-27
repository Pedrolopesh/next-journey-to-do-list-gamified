import type { PersonalTokenScope } from '@nextjourney/contracts';

/** The routes a personal token may reach, with the scopes they need. Nothing else is released. */
export const RELEASED: Record<string, PersonalTokenScope[]> = {
  'GET /v1/items': ['items:read'],
  'GET /v1/items/history': ['progress:read'],
  'POST /v1/items': ['items:write'],
  'PUT /v1/items/order': ['items:write'],
  'PATCH /v1/items/:id': ['items:write'],
  'DELETE /v1/items/:id': ['items:write'],
  'POST /v1/items/:id/checks': ['items:write'],
  'DELETE /v1/items/:id/checks/:checkId': ['items:write'],
  'GET /v1/categories': ['categories:read'],
  'POST /v1/categories': ['categories:write'],
  'PUT /v1/categories/order': ['categories:write'],
  'PATCH /v1/categories/:id': ['categories:write'],
  'DELETE /v1/categories/:id': ['categories:write'],
  'GET /v1/home': ['progress:read'],
  'GET /v1/achievements': ['progress:read'],
  'GET /v1/stories': ['progress:read'],
  'GET /v1/me/story/timeline': ['progress:read'],
  'GET /v1/stories/:slug/timeline': ['progress:read'],
};

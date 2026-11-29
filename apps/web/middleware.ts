// Routing middleware of the hosting: runs on every request of the site, before any file is served.
import { next } from '@vercel/functions';

import { gate } from './admin/gate.js';

export default async function middleware(request: Request): Promise<Response> {
  return (await gate(request, process.env, fetch)) ?? next();
}

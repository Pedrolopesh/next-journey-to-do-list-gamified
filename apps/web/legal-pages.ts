import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import type { Plugin } from 'vite';

import spec from '../api/openapi/public.json';
import { buildLegalDocuments } from '../api/src/modules/legal/legal-documents.js';
import {
  accountDeletionPage,
  legalPage,
  type PublicPage,
  supportPage,
} from '../api/src/modules/legal/legal-page.js';
import { apiDocsPages, DOCS_SCRIPT } from './api-docs/pages';
import { FRAME_ASSETS, renderSitePage } from './public-page-frame';

/** Public contact of the product; the environment of the build may replace it. */
const CONTACT_EMAIL = 'contact@wetechhub.com.br';
/** Same as the default `ACCOUNT_PURGE_DAYS` of the API, which the privacy policy states too. */
const PURGE_DAYS = 30;

/**
 * The public pages of the site, by path: the same content the API serves (same code), in the
 * themed frame of the site.
 */
export function publicPages(
  contactEmail: string = CONTACT_EMAIL,
  apiUrl?: string,
): Record<string, string> {
  const documents = buildLegalDocuments({ contactEmail });
  const pages: Record<string, PublicPage> = {
    'delete-account': accountDeletionPage({ contactEmail, purgeDays: PURGE_DAYS }),
    support: supportPage(contactEmail),
    'legal/privacy': legalPage(documents.privacy),
    'legal/terms': legalPage(documents.terms),
  };
  return {
    ...Object.fromEntries(
      Object.entries(pages).map(([path, page]) => [path, renderSitePage(page, path, contactEmail)]),
    ),
    ...apiDocsPages(spec, contactEmail, apiUrl),
  };
}

const require = createRequire(import.meta.url);

/** Files of the themed frame, written at fixed paths so the pages can name them. */
function frameAssets(): Record<string, Buffer> {
  return {
    [FRAME_ASSETS.pixelMedium]: readFileSync(
      require.resolve('@expo-google-fonts/pixelify-sans/500Medium/PixelifySans_500Medium.ttf'),
    ),
    [FRAME_ASSETS.pixelBold]: readFileSync(
      require.resolve('@expo-google-fonts/pixelify-sans/700Bold/PixelifySans_700Bold.ttf'),
    ),
    [FRAME_ASSETS.logo]: readFileSync(
      new URL('../mobile/assets/images/logo-livro.png', import.meta.url),
    ),
    [DOCS_SCRIPT]: readFileSync(new URL('./api-docs/docs-client.js', import.meta.url)),
  };
}

/** Writes each public page as a static file of the site: the URLs the app stores ask for. */
export function legalPagesPlugin(contactEmail?: string, apiUrl?: string): Plugin {
  return {
    name: 'nextjourney:legal-pages',
    generateBundle() {
      for (const [path, source] of Object.entries(
        publicPages(contactEmail || undefined, apiUrl || undefined),
      )) {
        this.emitFile({ type: 'asset', fileName: `${path}/index.html`, source });
      }
      for (const [fileName, source] of Object.entries(frameAssets())) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}

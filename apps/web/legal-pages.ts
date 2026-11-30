import type { Plugin } from 'vite';

import { buildLegalDocuments } from '../api/src/modules/legal/legal-documents.js';
import {
  renderAccountDeletionPage,
  renderLegalPage,
  renderSupportPage,
} from '../api/src/modules/legal/legal-page.js';

/** Public contact of the product; the environment of the build may replace it. */
const CONTACT_EMAIL = 'contact@wetechhub.com.br';
/** Same as the default `ACCOUNT_PURGE_DAYS` of the API, which the privacy policy states too. */
const PURGE_DAYS = 30;

/** The public pages of the site, by path, built by the same code that serves them in the API. */
export function publicPages(contactEmail: string = CONTACT_EMAIL): Record<string, string> {
  const documents = buildLegalDocuments({ contactEmail });
  return {
    'delete-account': renderAccountDeletionPage({ contactEmail, purgeDays: PURGE_DAYS }),
    support: renderSupportPage(contactEmail),
    'legal/privacy': renderLegalPage(documents.privacy),
    'legal/terms': renderLegalPage(documents.terms),
  };
}

/** Writes each public page as a static file of the site: the URLs the app stores ask for. */
export function legalPagesPlugin(contactEmail?: string): Plugin {
  return {
    name: 'nextjourney:legal-pages',
    generateBundle() {
      for (const [path, source] of Object.entries(publicPages(contactEmail || undefined))) {
        this.emitFile({ type: 'asset', fileName: `${path}/index.html`, source });
      }
    },
  };
}

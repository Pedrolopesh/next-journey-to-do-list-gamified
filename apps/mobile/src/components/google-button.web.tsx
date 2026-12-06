import { useEffect, useRef } from 'react';

import { googleClientId } from '@/features/auth/social-id-token.web';
import { log } from '@/logging';

import type { GoogleButtonProps } from './google-button';

type GoogleId = {
  initialize: (options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};
type GoogleWindow = Window & { google?: { accounts: { id: GoogleId } } };

const SCRIPT = 'https://accounts.google.com/gsi/client';
let loading: Promise<GoogleId> | undefined;

function loadGoogleId(): Promise<GoogleId> {
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const id = (window as GoogleWindow).google?.accounts.id;
      if (id) resolve(id);
      else reject(new Error('google identity unavailable'));
    };
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error('google identity failed to load'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function GoogleButton({ onIdToken }: GoogleButtonProps) {
  const holder = useRef<HTMLDivElement>(null);
  const callback = useRef(onIdToken);
  useEffect(() => {
    callback.current = onIdToken;
  }, [onIdToken]);

  useEffect(() => {
    loadGoogleId()
      .then((id) => {
        const parent = holder.current;
        if (!parent) return;
        id.initialize({
          client_id: googleClientId,
          callback: (response) => {
            if (response.credential) callback.current(response.credential);
          },
        });
        id.renderButton(parent, {
          theme: 'filled_black',
          size: 'large',
          text: 'continue_with',
          locale: 'pt-BR',
          width: Math.min(400, parent.clientWidth),
        });
      })
      .catch((cause: unknown) => {
        log.warn('auth.google_unavailable', { message: String(cause) });
      });
  }, []);

  return (
    <div
      ref={holder}
      style={{ display: 'flex', justifyContent: 'center', minHeight: 44, width: '100%' }}
    />
  );
}

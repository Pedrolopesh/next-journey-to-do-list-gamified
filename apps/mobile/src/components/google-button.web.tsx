import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { googleClientId } from '@/features/auth/social-id-token.web';
import { log } from '@/logging';

import { Button } from './button';
import type { GoogleButtonProps } from './google-button';
import { GoogleLogo } from './google-logo';

type GoogleId = {
  initialize: (options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};
type GoogleWindow = Window & { google?: { accounts: { id: GoogleId } } };

// Google's own button is drawn at this size, then stretched over the quest-style button
const GOOGLE_WIDTH = 400;
const GOOGLE_HEIGHT = 40;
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
          width: GOOGLE_WIDTH,
        });
      })
      .catch((cause: unknown) => {
        log.warn('auth.google_unavailable', { message: String(cause) });
      });
  }, []);

  const { t } = useTranslation();
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    // Google's button must be the thing clicked, so it is stretched to cover the whole drawn button
    const fit = () => {
      if (!holder.current) return;
      const scaleX = element.clientWidth / GOOGLE_WIDTH;
      const scaleY = element.clientHeight / GOOGLE_HEIGHT;
      holder.current.style.transform = `scale(${scaleX}, ${scaleY})`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={frame} style={{ position: 'relative', width: '100%' }}>
      <View pointerEvents="none">
        <Button
          label={t('auth.continueGoogle')}
          variant="google"
          icon={<GoogleLogo />}
          onPress={noop}
        />
      </View>
      <div
        ref={holder}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: GOOGLE_WIDTH,
          height: GOOGLE_HEIGHT,
          transformOrigin: 'top left',
          opacity: 0,
          overflow: 'hidden',
        }}
      />
    </div>
  );
}

function noop(): void {
  // the click is taken by Google's button laid over this one
}

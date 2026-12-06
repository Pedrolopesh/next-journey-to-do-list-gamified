import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

import type { BannerFrameHandle, BannerFrameProps } from './banner-frame.types';

/**
 * Browser version of the banner area: a sandboxed iframe (scripts only, its own opaque origin),
 * talking by postMessage. Only messages coming from this frame are accepted.
 */
export const BannerFrame = forwardRef<BannerFrameHandle, BannerFrameProps>(function BannerFrame(
  { html, onData, onError },
  ref,
) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const onDataRef = useRef(onData);
  useEffect(() => {
    onDataRef.current = onData;
  }, [onData]);

  useImperativeHandle(
    ref,
    // an opaque origin can only be addressed with '*'; the messages carry no secret
    () => ({ post: (data) => frameRef.current?.contentWindow?.postMessage(data, '*') }),
    [],
  );

  useEffect(() => {
    const receive = (event: MessageEvent<unknown>) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      if (typeof event.data === 'string') onDataRef.current(event.data);
    };
    window.addEventListener('message', receive);
    return () => {
      window.removeEventListener('message', receive);
    };
  }, []);

  return (
    <iframe
      ref={frameRef}
      srcDoc={html}
      sandbox="allow-scripts"
      title="banner"
      tabIndex={-1}
      onError={onError}
      style={{ flex: 1, border: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  );
});

import { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import type { BannerFrameHandle, BannerFrameProps } from './banner-frame.types';

export const BannerFrame = forwardRef<BannerFrameHandle, BannerFrameProps>(function BannerFrame(
  { html, onData, onError },
  ref,
) {
  const webViewRef = useRef<WebView<object>>(null);
  useImperativeHandle(ref, () => ({ post: (data) => webViewRef.current?.postMessage(data) }), []);

  return (
    // <object>: in 14.0.1 the default generic (undefined) wipes out the props in the types
    <WebView<object>
      ref={webViewRef}
      style={styles.webview}
      source={{ html }}
      originWhitelist={['about:blank']}
      onShouldStartLoadWithRequest={(request) => request.url === 'about:blank'}
      javaScriptEnabled
      domStorageEnabled={false}
      allowFileAccess={false}
      allowsLinkPreview={false}
      setSupportMultipleWindows={false}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      androidLayerType="hardware"
      onMessage={(event) => {
        onData(event.nativeEvent.data);
      }}
      onError={onError}
    />
  );
});

const styles = StyleSheet.create({
  webview: { flex: 1, backgroundColor: 'transparent' },
});

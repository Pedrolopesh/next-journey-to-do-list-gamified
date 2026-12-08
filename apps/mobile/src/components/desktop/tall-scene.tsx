import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { QG_ASPECT_RATIO } from '@/banner/banner-view';

type Props = { panel: { width: number; height: number }; children: ReactNode };

/** A scene keeps its shape: in a tall panel it takes the whole height and the sides are cut. */
export function TallScene({ panel, children }: Props) {
  const width = panel.height * QG_ASPECT_RATIO;
  return <View style={[styles.scene, { width, left: (panel.width - width) / 2 }]}>{children}</View>;
}

const styles = StyleSheet.create({ scene: { position: 'absolute', top: 0 } });

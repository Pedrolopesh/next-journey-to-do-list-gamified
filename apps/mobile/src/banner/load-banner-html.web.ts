import { Asset } from 'expo-asset';

import bannerAsset from '../../assets/banner/banner.html';

export async function loadBannerHtml(): Promise<string> {
  const response = await fetch(Asset.fromModule(bannerAsset).uri);
  if (!response.ok) throw new Error(`banner.html ${response.status}`);
  return response.text();
}

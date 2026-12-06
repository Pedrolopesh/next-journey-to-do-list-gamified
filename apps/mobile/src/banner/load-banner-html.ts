import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import bannerAsset from '../../assets/banner/banner.html';

export async function loadBannerHtml(): Promise<string> {
  const asset = Asset.fromModule(bannerAsset);
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('banner.html sem localUri');
  return new File(asset.localUri).text();
}

export type BannerFrameHandle = { post: (data: string) => void };

export type BannerFrameProps = {
  html: string;
  /** Raw text the banner sent; the view validates it. */
  onData: (data: string) => void;
  onError: () => void;
};

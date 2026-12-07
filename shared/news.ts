export const COMMISSION_CC_BY_URL = "https://creativecommons.org/licenses/by/4.0/";

export type NewsFeedItem = {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  licenseName: "CC BY 4.0";
  licenseUrl: typeof COMMISSION_CC_BY_URL;
};

export type NewsFeedSnapshot = {
  items: NewsFeedItem[];
  updatedAt: string;
};

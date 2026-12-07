import { describe, expect, it } from "vitest";
import type { NewsFeedItem } from "../shared/news";
import { deduplicateNews, parseNewsFeed } from "./news";

const commissionSource = {
  name: "Comissão Europeia",
  url: "https://commission.europa.eu/news/feed_en",
};

const recentDate = () => new Date(Date.now() - 60_000).toUTCString();
const newsItem = (id: string, title: string, daysAgo: number): NewsFeedItem => ({
  id,
  title,
  summary: "Dados mensais da construção.",
  source: "Fonte oficial",
  url: `https://commission.europa.eu/news/${id}`,
  publishedAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString(),
  licenseName: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
});

describe("parseNewsFeed", () => {
  it("parses a recent, on-topic RSS item and attaches its reuse attribution", () => {
    const xml = `
      <rss version="2.0"><channel><item>
        <title>Construction output rises across the market</title>
        <link>https://commission.europa.eu/news/construction-output</link>
        <pubDate>${recentDate()}</pubDate>
        <description>New construction industry figures describe current building activity.</description>
      </item></channel></rss>
    `;

    const items = parseNewsFeed(xml, commissionSource);

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: "Construction output rises across the market",
      source: "Comissão Europeia",
      url: "https://commission.europa.eu/news/construction-output",
      licenseName: "CC BY 4.0",
    });
    expect(items[0]?.licenseUrl).toBe("https://creativecommons.org/licenses/by/4.0/");
  });

  it("parses Atom links and summaries", () => {
    const xml = `
      <feed xmlns="http://www.w3.org/2005/Atom"><entry>
        <title>Production in construction increases in the euro area</title>
        <link rel="alternate" href="https://ec.europa.eu/eurostat/news/construction" />
        <updated>${new Date(Date.now() - 60_000).toISOString()}</updated>
        <summary type="html"><![CDATA[<p>Construction output and building activity changed this month.</p>]]></summary>
      </entry></feed>
    `;

    const items = parseNewsFeed(xml, { name: "Eurostat", url: "https://ec.europa.eu/eurostat/feed.atom" });

    expect(items).toHaveLength(1);
    expect(items[0]?.url).toBe("https://ec.europa.eu/eurostat/news/construction");
    expect(items[0]?.summary).toContain("Construction output and building activity");
  });

  it("keeps construction news within the 60-day rotation window", () => {
    const date = new Date(Date.now() - 48 * 24 * 60 * 60 * 1000).toUTCString();
    const xml = `
      <rss><channel><item>
        <title>Production in construction rises in the euro area</title>
        <link>https://commission.europa.eu/news/construction-monthly-update</link>
        <pubDate>${date}</pubDate>
        <description>Construction output and infrastructure activity changed this month.</description>
      </item></channel></rss>
    `;

    expect(parseNewsFeed(xml, commissionSource)).toHaveLength(1);
  });

  it("does not collapse monthly construction reports with similar wording", () => {
    const items = [
      newsItem("new-report", "Production in construction up by 0.1% in the euro area", 18),
      newsItem("prior-report", "Production in construction up by 1.8% in the euro area", 48),
    ];

    expect(deduplicateNews(items)).toHaveLength(2);
  });

  it("still removes highly similar articles published in the same week", () => {
    const items = [
      newsItem("latest-copy", "Production in construction up by 0.1% in the euro area", 2),
      newsItem("same-week-copy", "Production in construction up by 1.8% in the euro area", 3),
    ];

    expect(deduplicateNews(items)).toHaveLength(1);
  });

  it("excludes irrelevant, political, stale, future-dated and untrusted-link items", () => {
    const staleDate = new Date(Date.now() - 75 * 24 * 60 * 60 * 1000).toUTCString();
    const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toUTCString();
    const xml = `
      <rss><channel>
        <item><title>Football results today</title><link>https://commission.europa.eu/news/sport</link><pubDate>${recentDate()}</pubDate><description>Sports results.</description></item>
        <item><title>Construction campaign updates</title><link>https://commission.europa.eu/news/politics</link><pubDate>${recentDate()}</pubDate><description>Construction plans discussed during the election campaign.</description></item>
        <item><title>Construction market report</title><link>https://commission.europa.eu/news/stale</link><pubDate>${staleDate}</pubDate><description>Recent building activity.</description></item>
        <item><title>Construction market announcement</title><link>https://commission.europa.eu/news/future</link><pubDate>${futureDate}</pubDate><description>New construction activity.</description></item>
        <item><title>Construction market story</title><link>https://notreallyeuropa.eu/news/item</link><pubDate>${recentDate()}</pubDate><description>Building and infrastructure.</description></item>
      </channel></rss>
    `;

    expect(parseNewsFeed(xml, commissionSource)).toEqual([]);
  });
});

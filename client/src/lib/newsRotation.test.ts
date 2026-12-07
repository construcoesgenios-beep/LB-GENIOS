import { describe, expect, it } from "vitest";
import { chooseFeaturedNews } from "./newsRotation";

const items = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("chooseFeaturedNews", () => {
  it("returns null when there are no articles", () => {
    expect(chooseFeaturedNews([], null)).toBeNull();
  });

  it("chooses randomly among alternatives and avoids the previously shown article", () => {
    expect(chooseFeaturedNews(items, "a", () => 0)?.id).toBe("b");
    expect(chooseFeaturedNews(items, "a", () => 0.99)?.id).toBe("c");
  });

  it("uses the only available article when the feed contains one item", () => {
    expect(chooseFeaturedNews([{ id: "only" }], "only")?.id).toBe("only");
  });
});

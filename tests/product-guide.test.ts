import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { GUIDE_PRODUCTS, GUIDE_REVIEWED_AT, guidePrice } from "../shared/product-guide.ts";

const FIGURE = /[$¥]\s?\d/;

describe("/for-agents states prices in one place", () => {
  it("names a figure only in a product's price and its note", () => {
    for (const lang of ["zh", "en"] as const)
      for (const product of GUIDE_PRODUCTS[lang]) {
        const { price, priceNote, links, ...rest } = product;
        for (const [field, value] of Object.entries(rest)) expect(value, `${lang} ${product.id} ${field}`).not.toMatch(FIGURE);
        for (const link of links) expect(link.label).not.toMatch(FIGURE);
        expect(price).toBeTruthy();
      }
    // The page's own sentences (course or membership, the sources) name none either.
    expect(fs.readFileSync("client/src/pages/ProductGuide.tsx", "utf8")).not.toMatch(FIGURE);
  });

  it("always states the free community's and the enterprise prices", () => {
    for (const lang of ["zh", "en"] as const)
      for (const product of GUIDE_PRODUCTS[lang])
        if (product.id === "community" || product.id === "enterprise") expect(guidePrice(product)?.price).toBe(product.price);
  });

  it("carries today's facts", () => {
    const all = JSON.stringify(GUIDE_PRODUCTS);
    // ¥6,999 since 2026-11-14; three courses; the quarterly plan was retired on 2026-11-15.
    expect(all).toContain("¥6,999");
    expect(all).not.toMatch(/7,145|季度|quarterly|four-course|four courses/i);
    expect(GUIDE_REVIEWED_AT).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

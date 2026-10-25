import { CONTENT_TYPES } from "@workspace/content";
import { describe, expect, it } from "vitest";

import { comingSoonGame, GAMES } from "./registry";

describe("the game registry", () => {
  describe.each(GAMES.map((game) => [game.name, game]))("%s", (_, game) => {
    it("has a slug of lowercase letters and digits", () => {
      expect(game.slug).toMatch(/^[a-z\d]+$/);
    });

    it("lives at /<slug>", () => {
      expect(game.path).toBe(`/${game.slug}`);
    });
  });

  it("gives no two games the same slug", () => {
    const slugs = GAMES.map((game) => game.slug);
    const repeated = slugs.filter((slug, index) => slugs.indexOf(slug) < index);

    expect(repeated).toEqual([]);
  });

  it.each(["api", "join", "login", "settings"])(
    "leaves /%s to the hub",
    (segment) => {
      expect(GAMES.map((game) => game.slug)).not.toContain(segment);
    },
  );

  it.each(CONTENT_TYPES.map((contentType) => contentType.slug))(
    "has a game for %s's content type",
    (slug) => {
      expect(GAMES.map((game) => game.slug)).toContain(slug);
    },
  );
});

describe("comingSoonGame", () => {
  const riiddle = {
    slug: "riiddle",
    name: "riiddle",
    kind: "Brain teaser",
    tagline: "One riddle a day. One hint, if you must.",
    featured: false,
    live: false,
    path: "/riiddle",
  };
  const triivia = {
    slug: "triivia",
    name: "triivia",
    kind: "Quick quiz",
    tagline: "Five questions, sixty seconds, one team score.",
    featured: false,
    live: true,
    path: "/triivia",
  };
  const games = [riiddle, triivia];

  it("finds a registered game that isn't live yet", () => {
    expect(comingSoonGame("riiddle", games)).toBe(riiddle);
  });

  it("finds nothing for a live game", () => {
    expect(comingSoonGame("triivia", games)).toBeNull();
  });

  it("finds nothing for a slug no game has", () => {
    expect(comingSoonGame("jiigsaw", games)).toBeNull();
  });
});

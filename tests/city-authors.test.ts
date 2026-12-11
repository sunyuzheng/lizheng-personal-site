import { describe, expect, it } from "vitest";
import { projectAuthors } from "../scripts/wall/authors";
import { PROJECTS_SPACE_ID as space } from "../scripts/wall/posts";
describe("Link projects to public profiles", () => {
  it("uses member IDs even when two names are identical and excludes ambiguous and non-project posts", () => {
    const people = [
      { id: 1, uid: "abcd", name: "Sam" },
      { id: 2, uid: "efgh", name: "Sam" },
      { id: 3, uid: "ijkl", name: "" },
    ];
    expect(
      projectAuthors(
        [
          { space, post: 34, postAuthor: 2 },
          { space, post: 34, postAuthor: 2 },
          { space, post: 35, postAuthor: 1 },
          { space, post: 35, postAuthor: 2 },
          { space: 42, post: 36, postAuthor: 1 },
          { space, post: 37, postAuthor: 3 },
          { space, post: 38, postAuthor: 19 },
        ],
        people
      )
    ).toEqual({ 34: ["efgh", "Sam"] });
  });
});

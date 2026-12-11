import type { Interaction, MemberRecord } from "../community/circle";
import { PROJECTS_SPACE_ID } from "./posts";

/** The post's community_member_id (never its global user_id) is the same key
 * as the member record's id. Missing or conflicting evidence stays unlinked. */
export function projectAuthors(
  events: Pick<Interaction, "space" | "post" | "postAuthor">[],
  members: Pick<MemberRecord, "id" | "uid" | "name">[]
) {
  const byId = new Map(members.map(m => [m.id, m]));
  const owners = new Map<number, number>();
  for (const { space, post, postAuthor } of events) {
    if (!post || !postAuthor || space !== PROJECTS_SPACE_ID) continue;
    const last = owners.get(post);
    owners.set(
      post,
      last === undefined || last === postAuthor ? postAuthor : -1
    );
  }
  const result: Record<string, [string, string]> = {};
  for (const [post, id] of owners) {
    const member = byId.get(id);
    if (member?.name && /^[a-z0-9]{4,24}$/i.test(member.uid))
      result[post] = [member.uid, member.name];
  }
  return result;
}

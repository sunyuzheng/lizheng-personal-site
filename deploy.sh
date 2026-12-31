#!/bin/bash
# One release of the main site, start to finish, with a line of output per step.
#
#   ./deploy.sh        release the commit this checkout is on (any branch or worktree)
#   ./deploy.sh live   check the live site only
#
# A release: type check and tests, a build that does not take the domain, a check that the
# build starts, the domain pointed at it, a check of the live pages, the commit pushed to main.
# It stops at the first step that fails; before the domain moves, nothing live has changed.
# The domain moves only after the new build has answered, because one deployment serves both
# www and ask: a build that cannot start takes every question down with it (2026-10-01).
# It never commits: review and commit first.
set -u
cd "$(dirname "$0")"

SITE=https://www.lizheng.ai
GUEST=/guests/richard-liu
LOG=$(mktemp "${TMPDIR:-/tmp}/deploy.XXXXXX")

say() { printf '%s\n' "$*"; }
stop() { say "❌ 停在这一步：$*"; say "   详细输出：$LOG"; exit 1; }
status() { curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$@"; }
serving() { vercel inspect "$SITE" 2>&1 | grep -Eo 'https://[a-z0-9-]+\.vercel\.app' | head -1; }

live() {
  local bad=0 url got
  for url in "$SITE/" "$SITE/en" "$SITE/ask" "$SITE$GUEST" https://city.lizheng.ai/; do
    got=$(status "$url")
    [ "$got" = 200 ] || { say "   $url 返回 $got"; bad=1; }
  done
  curl -s --max-time 30 "$SITE/api/ask-lizheng/discovery/lists" | grep -q '^{"v":' ||
    { say "   问答列表接口返回的不是预期内容"; bad=1; }
  [ "$bad" = 0 ] && say "✅ 线上页面正常"
  return "$bad"
}

if [ "${1:-}" = live ]; then
  live || exit 1
  vercel inspect "$SITE" 2>&1 | grep -E '^ +created' | sed -E 's/^ +created[[:space:]]+/   线上这份构建于 /'
  exit 0
fi

[ -z "$(git status --porcelain)" ] || stop "还有没提交的改动（本脚本不会替你提交）"
git fetch -q origin || stop "拉取远端失败"
[ "$(git rev-list --count HEAD..origin/main)" = 0 ] || stop "main 上有这里没有的提交，先 rebase 再发"
[ "$(git rev-list --count origin/main..HEAD)" != 0 ] || stop "这里没有 main 还没有的提交"
RELEASE=$(git rev-parse HEAD) || stop "无法确认发布版本"
unchanged() {
  [ "$(git rev-parse HEAD)" = "$RELEASE" ] && [ -z "$(git status --porcelain)" ] ||
    stop "发布期间本地代码变了，请重新检查"
}

pnpm check >"$LOG" 2>&1 || stop "类型检查没过"
pnpm test >"$LOG" 2>&1 || stop "测试没过"
say "✅ 类型检查和测试通过"

unchanged
vercel deploy --prod --skip-domain --build-env "LIZHENG_STAGED_SHA=$RELEASE" --yes >"$LOG" 2>&1 || stop "构建失败"
BUILD=$(grep -Eo 'https://[a-z0-9-]+\.vercel\.app' "$LOG" | tail -1)
[ -n "$BUILD" ] || stop "构建没有给出地址"

# Does the new build start? Its pages answer, and the ask function turns away a request with
# no session (403); a function that crashed on start answers 500.
on_build() { vercel curl "$1" --deployment "$BUILD" -- -s -o /dev/null -w '%{http_code}\n' "${@:2}" 2>/dev/null | tail -1; }
for page in / /en /search/zh.json /ask-app /guests "$GUEST"; do
  got=$(on_build "$page")
  [ "$got" = 200 ] || stop "新构建的 $page 返回 $got"
done
got=$(on_build /api/ask-lizheng/ask -X POST -H "Origin: $SITE" -H 'Content-Type: application/json' -d '{}')
[ "$got" = 403 ] || stop "问问立正的接口返回 $got（应为 403），函数没有正常启动"
say "✅ 新构建能正常启动"

# Another session may have released while this one built: promoting now would undo its work.
git fetch -q origin || stop "拉取远端失败"
unchanged
[ "$(git rev-list --count HEAD..origin/main)" = 0 ] || stop "构建期间 main 有了新提交，先 rebase 再发"

BEFORE=$(serving)
vercel promote "$BUILD" --yes >>"$LOG" 2>&1 || stop "切换域名失败"
sleep 6
live || stop "切换后线上不对。退回上一版：vercel rollback $BEFORE"

git push -q origin "$RELEASE:refs/heads/main" || stop "线上已切换，但推送失败：请核对 main 和 $RELEASE"
say "✅ 已上线 ${RELEASE:0:7}，已推送 main。可跑 ./deploy.sh live 复查线上。"
rm -f "$LOG"

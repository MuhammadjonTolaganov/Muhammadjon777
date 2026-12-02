#!/usr/bin/env bash
# =============================================================================
#  Notion "Claude code" sahifasidagi hamma SKILL + MCP ni GLOBAL o'rnatadi.
#  Manba: https://app.notion.com/p/Claude-code-3d8f91d72bf0802791fdfcac5901da73
#
#  Ishlatish (macOS / Linux / Windows'da Git Bash yoki WSL):
#      bash install-claude-stack.sh
#
#  Hammasi global (~/.claude/) ga o'rnatiladi — bitta proyekt ichida qolmaydi.
# =============================================================================
set -u

ok()   { printf '\033[32m  OK  \033[0m %s\n' "$1"; }
warn() { printf '\033[33m SKIP \033[0m %s\n' "$1"; }
step() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }

run() { # run "<tavsif>" <buyruq...>
  local desc="$1"; shift
  if "$@" >/tmp/claude-stack.log 2>&1; then
    ok "$desc"
  else
    warn "$desc  (xato — tafsilot: /tmp/claude-stack.log)"
    tail -n 5 /tmp/claude-stack.log | sed 's/^/        /'
  fi
}

# -----------------------------------------------------------------------------
step "0. Kerakli instrumentlar (Notion: 'Keraklik instrumentlar')"
# -----------------------------------------------------------------------------
if command -v node >/dev/null 2>&1; then
  ok "Node.js $(node -v)"
else
  echo "  !! Node.js topilmadi. https://nodejs.org/en dan o'rnating va skriptni qayta ishga tushiring."
  exit 1
fi
command -v claude >/dev/null 2>&1 && ok "Claude Code $(claude --version 2>/dev/null)" \
  || { echo "  !! 'claude' topilmadi: npm install -g @anthropic-ai/claude-code"; exit 1; }

# -----------------------------------------------------------------------------
step "1. SKILL'lar — 'npx skills' orqali global (-g)"
# -----------------------------------------------------------------------------
# Marketing skill (53 ta skill)
run "Marketing skills (coreyhaines31/marketingskills)" \
    npx -y skills@latest add coreyhaines31/marketingskills -g -y -a claude-code

# Task observer  (One Skill to Rule Them All)
run "Task observer (rebelytics/one-skill-to-rule-them-all)" \
    npx -y skills@latest add rebelytics/one-skill-to-rule-them-all --skill task-observer -g -y -a claude-code

# Find skills skill
run "Find skills (vercel-labs/skills)" \
    npx -y skills@latest add vercel-labs/skills --skill find-skills -g -y -a claude-code

# Impeccable — dizayn lug'ati
run "Impeccable (pbakaus/impeccable)" \
    npx -y skills@latest add pbakaus/impeccable -g -y -a claude-code

# -----------------------------------------------------------------------------
step "2. PLUGIN ko'rinishidagi skill'lar — 'claude plugin'"
# -----------------------------------------------------------------------------
# Super powers
run "marketplace: obra/superpowers"            claude plugin marketplace add obra/superpowers
run "plugin: superpowers"                      claude plugin install superpowers@superpowers

# UI UX Pro Max
run "marketplace: nextlevelbuilder/ui-ux-pro-max-skill" \
    claude plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
run "plugin: ui-ux-pro-max"                    claude plugin install ui-ux-pro-max@ui-ux-pro-max-skill

# -----------------------------------------------------------------------------
step "3. Claude Mem — xotira (o'zining installeri bor)"
# -----------------------------------------------------------------------------
# Diqqat: 'npm install -g claude-mem' YETARLI EMAS (hook va worker o'rnatmaydi).
run "claude-mem install" npx -y claude-mem install

# -----------------------------------------------------------------------------
step "4. MCP serverlar — global (--scope user)"
# -----------------------------------------------------------------------------
run "MCP: Higgsfield"  claude mcp add --scope user --transport http higgsfield  https://mcp.higgsfield.ai/mcp
run "MCP: Notion"      claude mcp add --scope user --transport http notion      https://mcp.notion.com/mcp
# Palmier Pro — macOS ilovasi; MCP localhost'da ishlaydi, ilova ochiq turishi kerak.
run "MCP: Palmier Pro" claude mcp add --scope user --transport http palmier-pro http://127.0.0.1:19789/mcp

# -----------------------------------------------------------------------------
step "TUGADI — qo'lda bajariladigan 2 ta qadam"
# -----------------------------------------------------------------------------
cat <<'EOF'

  1) ChatPlace MCP  (akkaunt bilan kirish SHART)
       https://app.chatplace.io/settings/mcp/  ni oching, login qiling,
       u yerdagi shaxsiy MCP havolangizni nusxalang, keyin:

       claude mcp add --scope user --transport http chatplace "<SIZNING_HAVOLANGIZ>"

  2) Agent Reach  (o'z o'rnatuvchisi bor — agentga topshiriladi)
       Claude Code'ni oching va shu xabarni yuboring:

       Install Agent Reach: https://raw.githubusercontent.com/Panniantong/Agent-Reach/main/docs/install.md

  Tekshirish:
       claude mcp list
       npx skills list
       claude plugin marketplace list

EOF

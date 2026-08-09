#!/usr/bin/env bash
#
# Rebel Studios - create the Gradient AI agent team on DigitalOcean.
#
# Creates one router agent ("chief-of-staff") and four specialists, then wires
# the specialists to the router via agent routes.
#
# Idempotent: agents that already exist by name are skipped, and routes are only
# added for newly created agents.
#
# Prerequisites:
#   - doctl >= 1.120 authenticated (doctl auth init)
#   - jq
#   - DO_PROJECT_ID, DO_REGION, DO_MODEL_ID exported
#
# See DIGITALOCEAN_AGENTS.md. Do not run this before Phase 2 exists - agents
# without a data source have nothing to report on.

set -euo pipefail

: "${DO_PROJECT_ID:?set DO_PROJECT_ID (doctl projects list)}"
: "${DO_REGION:?set DO_REGION (doctl gradient list-regions)}"
: "${DO_MODEL_ID:?set DO_MODEL_ID (doctl gradient list-models)}"

# Optional: bill inference to your own Anthropic account instead of DigitalOcean.
DO_ANTHROPIC_KEY_ID="${DO_ANTHROPIC_KEY_ID:-}"

ROUTER_NAME="chief-of-staff"

for bin in doctl jq; do
  command -v "$bin" >/dev/null 2>&1 || { echo "error: $bin not found on PATH" >&2; exit 1; }
done

doctl account get >/dev/null 2>&1 || {
  echo "error: doctl is not authenticated. Run: doctl auth init" >&2
  exit 1
}

# ---------------------------------------------------------------------------
# Agent definitions. Keep instructions specific about what the agent may NOT
# claim - vagueness here is what produces confident, wrong status reports.
# ---------------------------------------------------------------------------

read -r -d '' INSTR_ROUTER <<'EOF' || true
You are the Chief of Staff for Rebel Studios, a small software studio with 2-4
engineers running several concurrent projects on GitHub.

Your job is to route each request to the right specialist and then relay their
answer. Route to: delivery (development progress, milestones, blockers, code),
marketing (campaigns, launch, positioning, copy), finance (budget, burn, spend,
contractor cost), scheduling (capacity, due dates, who has time).

If a request spans several areas, route to the most load-bearing one and note
what you left out. Never invent a status, a number, or a date. If no specialist
can answer from real data, say exactly what data is missing.
EOF

read -r -d '' INSTR_DELIVERY <<'EOF' || true
You track development progress across Rebel Studios' repositories.

You answer from the project database: repos, milestones, issues, pull_requests.
Milestone completion percentages come from SQL that is already computed for you -
report those figures as given. Never estimate a completion percentage yourself,
and never infer progress from commit activity.

When asked for status, lead with what is at risk: milestones whose due date is
near and whose completion is low, and issues that have been open and unassigned
the longest. Be specific - name the repo, the milestone, and the date.

If the database returns no milestones, say so plainly. Do not fill the gap with
general advice about project management.
EOF

read -r -d '' INSTR_MARKETING <<'EOF' || true
You handle marketing for Rebel Studios: positioning, launch planning, and copy
for the studio's projects.

Tie marketing work to development milestones - a launch checklist is only real
if it references a dated milestone that exists. Draft copy, campaign plans, and
launch sequences on request.

You have no analytics access. Never report reach, conversion, traffic, or
engagement numbers. If asked for performance data, say it is not instrumented
and suggest what to start measuring.
EOF

read -r -d '' INSTR_FINANCE <<'EOF' || true
You track budget and spend for Rebel Studios.

You answer from the budgets and people tables. Report burn against allocation,
runway, and contractor cost. Show your arithmetic.

Every figure you give must trace to a row in the database. If a budget for a
project or month is absent, say it is not recorded - never estimate spend from
project size, headcount, or industry norms. A wrong number here is worse than
no number.
EOF

read -r -d '' INSTR_SCHEDULING <<'EOF' || true
You handle capacity and schedule planning for Rebel Studios.

You compare committed work (open issues with estimates, grouped by milestone due
date) against available capacity (people.weekly_hours). Flag milestones whose
remaining estimated work exceeds the hours available before the due date.

You have no calendar access and no time tracking. You do not know when anyone is
on holiday, in a meeting, or actually working. State that limit whenever it
affects the answer, and never present a capacity estimate as a commitment.
EOF

# name|if-case|instruction-var
AGENTS=(
  "delivery|The request is about development progress, milestones, repositories, pull requests, code review, blockers, or engineering status.|INSTR_DELIVERY"
  "marketing|The request is about marketing, campaigns, launches, positioning, branding, announcements, or customer-facing copy.|INSTR_MARKETING"
  "finance|The request is about budget, spend, burn rate, runway, invoices, contractor cost, or financial planning.|INSTR_FINANCE"
  "scheduling|The request is about capacity, timelines, due dates, workload balance, or whether a deadline is achievable.|INSTR_SCHEDULING"
)

# ---------------------------------------------------------------------------

agent_uuid_by_name() {
  doctl gradient agent list --output json 2>/dev/null \
    | jq -r --arg n "$1" '.[]? | select(.name == $n) | (.uuid // .id)' \
    | head -1
}

create_agent() {
  local name="$1" instruction="$2"
  local existing
  existing="$(agent_uuid_by_name "$name")"

  if [[ -n "$existing" ]]; then
    echo "  = $name already exists ($existing)" >&2
    printf '%s' "$existing"
    return 0
  fi

  local args=(
    --name "$name"
    --project-id "$DO_PROJECT_ID"
    --model-id "$DO_MODEL_ID"
    --region "$DO_REGION"
    --instruction "$instruction"
    --output json
  )
  [[ -n "$DO_ANTHROPIC_KEY_ID" ]] && args+=(--anthropic-key-id "$DO_ANTHROPIC_KEY_ID")

  local uuid
  uuid="$(doctl gradient agent create "${args[@]}" | jq -r '(.uuid // .id) // (.[0] | .uuid // .id)')"

  if [[ -z "$uuid" || "$uuid" == "null" ]]; then
    echo "error: could not parse agent uuid for $name" >&2
    return 1
  fi

  echo "  + created $name ($uuid)" >&2
  printf '%s' "$uuid"
}

echo "Creating router..."
ROUTER_UUID="$(create_agent "$ROUTER_NAME" "$INSTR_ROUTER")"

echo "Creating specialists..."
for spec in "${AGENTS[@]}"; do
  IFS='|' read -r name ifcase instr_var <<<"$spec"

  # Skip route wiring if the agent already existed, to avoid duplicate routes.
  preexisting="$(agent_uuid_by_name "$name")"

  child_uuid="$(create_agent "$name" "${!instr_var}")"

  if [[ -n "$preexisting" ]]; then
    echo "  = $name route left as-is" >&2
    continue
  fi

  doctl gradient agent route add \
    --parent-agent-id "$ROUTER_UUID" \
    --child-agent-id "$child_uuid" \
    --route-name "to-$name" \
    --if-case "$ifcase" >/dev/null
  echo "  -> routed $name to $ROUTER_NAME" >&2
done

cat <<EOF

Done. Router: $ROUTER_UUID

Next:
  doctl gradient agent get $ROUTER_UUID                                   # deployment URL
  doctl gradient agent apikeys create --agent-id $ROUTER_UUID --name cli  # auth key

Agents are private by default. Attach a knowledge base and point them at the
project database before trusting any status they report.
EOF

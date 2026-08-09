# Rebel Studios — AI Agent Team Setup

Goal: milestone-driven coordination across Rebel Studios' projects — development
progress, project management, scheduling, budgets, and marketing — for a team of
2–4 engineers.

This document is the plan and the commands. `scripts/do-bootstrap.sh` automates
the DigitalOcean part once the prerequisites are real.

---

## Read this first: the blocker

I checked your GitHub account before writing any of this.

**16 repositories. Zero issues. Zero milestones. No organization.**

That matters more than any infrastructure decision, because the agents you're
describing — "coordinate development progress, make sure milestones are reached"
— all work the same way: they read the state of your projects and reason about
it. Right now there is no state for them to read. A milestone-tracking agent
pointed at Rebel Studios today would correctly and confidently report that there
are no milestones, every night, forever.

So the sequencing has to be: **create the data, then automate reading it.** The
DigitalOcean spend belongs in Phase 2, not Phase 0. Phases 0 and 1 are free and
deliver most of the value.

I've written all four phases below. Phase 0 is the one to do this week.

---

## Your current repo landscape

| Repo | Last push | Note |
|---|---|---|
| ChessGameplay | 2026-08-07 | active |
| REbEL-TERMINAL | 2026-07-23 | active |
| Canary-Index---Biotech | 2026-06-30 | active |
| Enableable-ai | 2026-06-15 | active |
| RebelCHESS | 2026-06-04 | active |
| REbEl-CRM | 2026-05-01 | |
| REbEL-CAPITAL-WEBSITE | 2026-04-26 | |
| RebelMusicSheet | 2026-04-20 | |
| RebelOutsourcingDash | 2026-04-13 | |
| suppbot | 2026-04-06 | public |
| RebelTRADING | 2026-03-11 | |
| RebelCHESS-LOCAL02 | 2026-03-10 | duplicate? |
| RebelCHESS-LOCAL01 | 2026-03-10 | duplicate? |
| RebelCHESS-LOCAL | 2026-03-10 | duplicate? |
| ATCCRM | 2024-09-21 | dormant |
| public | 2024-09-22 | dormant |

Two things to fix before agents touch this:

1. **Five chess repos** — `RebelCHESS`, three `-LOCAL*` variants, and
   `ChessGameplay`. Any agent reporting on "the chess project" will double-count
   or pick the wrong one. Consolidate to one repo with branches; archive the rest.
2. **Everything is on a personal account.** With 2–4 engineers you need an
   organization: shared ownership, teams, org-level Projects, and permissions that
   survive you losing a laptop. Repos owned by `Gitmjgood` personally are a
   business continuity problem, not just an inconvenience.

---

## Phase 0 — Make the work legible (this week, $0, no DigitalOcean)

Nothing below requires the DigitalOcean account. Do it first anyway — it is the
foundation every later phase reads from.

### 0.1 Create the organization

In GitHub: **your profile → Settings → Organizations → New organization** (Free
tier is fine). Name it `rebel-studios`.

Then transfer repos in — **Repo → Settings → General → Transfer ownership.**
Transfers preserve issues, stars, and git history, and GitHub leaves a redirect
behind so existing clones keep working.

Start with the five active ones: `ChessGameplay`, `REbEL-TERMINAL`,
`Canary-Index---Biotech`, `Enableable-ai`, `RebelCHESS`.

Archive the dormant and duplicate repos (**Settings → Archive this repository**)
— archived repos are read-only and stop polluting every report.

### 0.2 Invite the engineers

**Organization → People → Invite member.** Make a `engineers` team, give it
`Write` on the active repos. Not admin.

### 0.3 Define milestones where they actually live

For each active project, in that repo: **Issues → Milestones → New milestone.**
Give every one a **due date** — a milestone without a due date is invisible to
scheduling logic and is the single most common reason this kind of automation
produces nothing useful.

Aim for milestones 2–6 weeks out. "V1 launch" six months away is not trackable.

### 0.4 One Project board across all repos

**Organization → Projects → New project → Roadmap.** Add all active repos as
sources. This is the cross-project view you're missing today, and it is also the
thing the agents will summarize.

Add custom fields the agents will need later — they cost nothing now and are
painful to backfill:

- `Estimate` (number, days)
- `Priority` (single-select: P0/P1/P2)
- `Track` (single-select: Development / Marketing / Ops)

### 0.5 Get issues written

This is the part that requires human discipline, and no agent can substitute for
it. The rule that works for small teams: **if it takes more than half a day, it's
an issue, and it's attached to a milestone.**

Two weeks of this and you'll have a real dataset. Then the agents have something
to say.

---

## Phase 1 — Code review agent (week 2, ~$0, still no DigitalOcean)

You asked for code review. This one does **not** belong on DigitalOcean, and
building it as a Gradient agent would be a mistake — a Gradient agent has no
repo, no shell, and no way to verify what it claims.

Use Claude Code as a GitHub Action instead. It runs on GitHub's runners, costs
nothing at your volume, and its output lands as PR review comments a human
approves.

In each active repo, add `.github/workflows/claude-review.yml`:

```yaml
name: Claude Review
on:
  pull_request:
    types: [opened, synchronize]
  issue_comment:
    types: [created]

jobs:
  review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
      - uses: anthropics/claude-code-action@v1
        with:
          anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
```

Add `ANTHROPIC_API_KEY` once at **organization level** (Org → Settings → Secrets
→ Actions) and every repo inherits it.

With 2–4 engineers, this is probably the highest value-per-hour item on the whole
list. Do it before anything on DigitalOcean.

---

## Phase 2 — The data layer (DigitalOcean starts here)

Now the part you actually asked about. The reason this comes third: agents need a
queryable snapshot of project state, and GitHub's API is too slow and rate-limited
to hit live on every question.

### Architecture

```
GitHub (issues, milestones, PRs)          You (budgets, rates, hours)
            |                                        |
            +------------------+---------------------+
                               |
                    App Platform cron job
                    (nightly collector)
                               |
                    Managed Postgres  <-- system of record for agents
                               |
                    Gradient AI agents
                    (router + specialists)
```

Budgets and schedules are the reason Postgres is here rather than just pointing
agents at GitHub: GitHub has no concept of money, contractor rates, or hours.
Those tables are yours.

### 2.1 Set up the CLI

```bash
brew install doctl jq          # macOS
# snap install doctl && sudo apt-get install -y jq   # Linux

doctl auth init --context rebel     # paste the token at the prompt
doctl auth switch --context rebel
doctl account get
chmod 600 ~/.config/doctl/config.yaml
```

**Never paste your DigitalOcean token into a chat, a commit, or a file in a
repo.** It is a full-account credential that bills to your card. If it has been
pasted anywhere shared, regenerate it at **API → Tokens** before continuing.

### 2.2 Project, database, billing alert

```bash
doctl projects create --name "rebel-agents" --purpose "AI agent team" --environment Production
doctl projects list        # note the ID

doctl databases create rebel-agents-db \
  --engine pg --version 16 --size db-s-1vcpu-1gb --num-nodes 1 --region tor1

doctl databases connection rebel-agents-db --format URI
```

Then in the control panel: **Settings → Billing → Billing alerts.** Set one at an
amount that would annoy you and one at an amount that would hurt. Do this before
you create any agents, not after — token billing is easy to leave running.

### 2.3 The collector

A scheduled job that walks the org's repos and writes issues, milestones, PRs,
and their due dates into Postgres. Schema sketch:

```sql
CREATE TABLE repos       (id BIGINT PRIMARY KEY, name TEXT, archived BOOL);
CREATE TABLE milestones  (id BIGINT PRIMARY KEY, repo_id BIGINT, title TEXT,
                          due_on DATE, state TEXT, open_issues INT, closed_issues INT);
CREATE TABLE issues      (id BIGINT PRIMARY KEY, repo_id BIGINT, milestone_id BIGINT,
                          title TEXT, state TEXT, assignee TEXT, estimate NUMERIC,
                          priority TEXT, track TEXT, created_at TIMESTAMPTZ, closed_at TIMESTAMPTZ);
CREATE TABLE pull_requests (id BIGINT PRIMARY KEY, repo_id BIGINT, author TEXT,
                          opened_at TIMESTAMPTZ, merged_at TIMESTAMPTZ, additions INT, deletions INT);

-- Yours, not GitHub's:
CREATE TABLE budgets     (project TEXT, month DATE, allocated NUMERIC, spent NUMERIC);
CREATE TABLE people      (github_login TEXT PRIMARY KEY, name TEXT, hourly_rate NUMERIC, weekly_hours INT);
```

Deploy as an App Platform **Job** with a cron schedule (`0 6 * * *`), not a
Droplet — no server to patch, and it costs a few dollars a month.

**Milestone health is a derived query, not an AI task.** Write it in SQL:

```sql
SELECT r.name, m.title, m.due_on,
       m.closed_issues::float / NULLIF(m.open_issues + m.closed_issues, 0) AS pct_done,
       m.due_on - CURRENT_DATE AS days_left
FROM milestones m JOIN repos r ON r.id = m.repo_id
WHERE m.state = 'open'
ORDER BY m.due_on;
```

An agent that calls this is reliable. An agent that eyeballs raw issue lists and
estimates completion is not — it will hallucinate percentages. Keep the arithmetic
in SQL and let the model handle language.

---

## Phase 3 — The agents

Only now does `scripts/do-bootstrap.sh` make sense.

```bash
export DO_PROJECT_ID="<from 2.2>"
export DO_REGION="tor1"
export DO_MODEL_ID="<see below>"
./scripts/do-bootstrap.sh
```

Find your region and model first:

```bash
doctl gradient list-regions
doctl gradient list-models --output json | jq -r '.[] | "\(.uuid)  \(.name)"'
```

The script creates a router plus four specialists and wires them together:

```
                chief-of-staff (router)
                        |
    +-----------+-------+--------+------------+
    |           |                |            |
 delivery   marketing        finance      scheduling
```

Routing is `doctl gradient agent route add --parent-agent-id ... --child-agent-id
... --if-case "..."`. The parent matches the user's message against each route's
if-case and hands off. That is the actual mechanism behind "a team of agents" —
there is no separate orchestration product.

The script is idempotent: it skips any agent whose name already exists.

### What each agent should and shouldn't do

| Agent | Reads | Genuinely good at | Don't ask it to |
|---|---|---|---|
| delivery | milestone/issue tables | nightly standup, "what slipped and why", blocked-issue digest | estimate work it can't see |
| marketing | KB of positioning docs, launch checklists | draft copy, campaign plans, launch checklists per milestone | report metrics you don't collect |
| finance | budgets, people, PR volume | burn vs. allocation, "can we afford a contractor for Q4" | invent spend data |
| scheduling | milestone due dates, people.weekly_hours | capacity vs. commitment, "is this due date real" | manage calendars it has no access to |

**On scheduling and time management specifically:** these need data that does not
exist yet anywhere in your setup — no calendar integration, no time tracking, no
capacity records. The `people` table above is the minimum. Until someone records
hours, a scheduling agent is guessing, and it will guess confidently. Treat Phase
3 scheduling as the last thing you build, not the first.

### Knowledge bases

An agent with no data is a chatbot in a costume. Attach real documents:

```bash
doctl spaces bucket create rebel-kb --region "$DO_REGION"
# upload docs via the control panel or s3cmd

doctl gradient knowledge-base create \
  --name "rebel-kb" --project-id "$DO_PROJECT_ID" --region "$DO_REGION" \
  --data-sources '<spaces source spec>' --embedding-model-uuid "<from list-models>"

doctl gradient knowledge-base attach --knowledge-base-id <uuid> --agent-id <uuid>
doctl gradient knowledge-base list-indexing-jobs --knowledge-base-id <uuid>
```

Re-indexing is not automatic — schedule it or re-run after document changes.

### Talking to them

```bash
doctl gradient agent apikeys create --agent-id <router-uuid> --name "cli"
doctl gradient agent get <router-uuid>     # returns the deployment URL
```

Endpoints are OpenAI-chat-completions compatible, so any OpenAI SDK works. New
deployments are private by default; `doctl gradient agent update-visibility`
changes that. Leave them private until you trust the guardrails.

---

## Phase 4 — Push, don't pull

The failure mode of every internal agent is that nobody visits it. Once Phase 3
works, make it come to the team:

- Nightly delivery digest → Slack/Discord, posted by the collector job.
- Milestone-at-risk alert when `days_left < 7 AND pct_done < 0.6`.
- Weekly burn summary → email.

These are cron jobs calling the agent endpoint, not new agents.

---

## Honest cost and effort estimate

| Phase | DigitalOcean cost | Your effort |
|---|---|---|
| 0 — org, milestones, issues | $0 | 4–6 hrs setup, then ongoing discipline |
| 1 — code review action | $0 (Anthropic API usage only) | 1 hr |
| 2 — Postgres + collector | ~$15–20/mo | 1–2 days of dev |
| 3 — Gradient agents | usage-based, ~$10–40/mo at your scale | 1 day + tuning |
| 4 — notifications | negligible | half a day |

For 2–4 engineers, Phases 0 and 1 deliver most of the benefit. Phase 2 is where
real engineering time goes. Don't start Phase 3 until the collector has two weeks
of data in it — you cannot evaluate whether an agent is useful against an empty
database.

---

## References

- [Gradient AI Platform](https://www.digitalocean.com/products/ai-platform)
- [doctl gradient reference](https://docs.digitalocean.com/reference/doctl/reference/gradient/)
- [Creating agents](https://docs.digitalocean.com/products/gradient-ai-platform/how-to/create-agents/)
- [Knowledge bases](https://docs.digitalocean.com/products/knowledge-bases/reference/)
- [Gradient pricing](https://www.digitalocean.com/pricing/gen-ai)
- [Transferring repositories](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository)

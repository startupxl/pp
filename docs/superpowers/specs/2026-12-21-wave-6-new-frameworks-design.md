# Wave 6: Offer Fit, Market Gap and credit lines

**Status:** approach and design approved by the owner in chat on 2026-12-21 ("Approve option 1").
**Builds on:** `2026-12-17-app-redesign-design.md` (frame, tokens, page principles).

## Why

The owner shared two infographics of popular frameworks and asked what the pack was missing. The two strongest gaps were a tool that checks an offer against what customers need, and a tool for finding a market position rivals don't hold.

## The constraint that shaped this

- Strategyzer reserves the Value Proposition Canvas for software use, "in original or adapted form", unless it gives permission: https://www.strategyzer.com/legal/usage-of-our-tools
- BLUE OCEAN STRATEGY is a registered US trademark (reg. 3681261 and others). We found no published terms for using its tools in software.

## Approaches

| Approach | Trade-off | |
|---|---|---|
| Our own tools for the same two jobs | Lowers the risk, doesn't remove it. No famous names | **Chosen** |
| Ask both owners first | Famous names; unknown wait and cost | Rejected for now |
| PDCA and a 7-step problem path instead | Look lower risk (not checked); less useful to customers | Not in this wave |

## Goals

1. **Offer Fit** (goal: Customers and market). Answers "does what we offer match what customers need, and can we prove it?"
2. **Market Gap** (goal: Decide where to compete). Answers "where would our plan stand apart from rivals, and what pays for it?"
3. **Credit lines** where a framework rests on someone's named work: Lean Canvas (live today with no credit) and Market Gap.

## Must not

- Use the names Value Proposition Canvas, Blue Ocean, Four Actions, ERRC or Strategy Canvas anywhere a person can read them, or in search keywords.
- Copy those tools' layouts: no circle-and-square canvas, no customer jobs / pains / gains paired with relievers / creators, no four-box eliminate / reduce / raise / create grid.
- Reuse wording or drawings from the infographics.
- Invent numbers. A score nobody entered is "not scored", never 0.

## Offer Fit

**Stored data:** `{ customer: "", needs: [{ id, need, matters, today, answer, proof }], extras: [string] }`

| Field | Meaning |
|---|---|
| `customer` | Who this is for, one line |
| `matters` | 1 to 5; blank means not rated |
| `today` | What they do about it now |
| `answer` | What our offer does about it; not blank means "answered" |
| `proof` | `none`, `said`, `tried`, `paid`. Only `tried` and `paid` count as proof |
| `extras` | Parts of the offer that answer no need on the list |

**Answers shown**
- "Needs that matter most" are those rated 4 or 5. Headline: "3 of 5", labelled "Needs that matter most, answered". When none are rated 4 or 5, it counts every need and is labelled "Needs answered".
- Biggest unanswered need: the highest-rated one with no answer; the first in the list wins a tie.
- "2 of 3 answers have proof."
- "2 parts of your offer that nobody asked for."

**Coach:** can add a need, or add an answer to a need already on the list. It can't set proof, because proof is a fact only the person knows.

## Market Gap

**Stored data:** `{ rivals: [name], factors: [{ id, name, you, rivals: [score], plan }] }`

- Scores run from 0 (not offered) to 10 (best a buyer could get). Blank means not scored.
- `factors[n].rivals[i]` is the score of `rivals[i]`. Removing a rival removes its score from every factor in the same save.
- `plan` blank means "keep as today". **The move is worked out from today and plan, not stored**, so the two can never disagree: plan 0 is Drop, lower is Cut back, equal is Keep, higher is Raise, and higher from 0 is Add.
- Picking a move fills in a starting plan score, which the person can change: Drop 0, Cut back half, Keep blank, Raise today + 3 (at most 10), Add 7. Only moves that are possible are offered.
- Up to three rivals can be added.

**Answers shown**
- A factor stands apart when your score is at least 3 points from every rival that has a score. Headline: "4 of 8", labelled "Factors where your plan stands apart", with "Today it's 1."
- A line chart of today, plan and each rival across the factors, numbered to match the list. Lines differ by dash and marker as well as colour.
- If you raise or add without cutting: a note that nothing pays for it. If you only cut: a note that buyers get no new reason to choose you.

**Coach:** can add a factor, or suggest a move for a factor already on the list. A move that isn't possible is refused.

## Credit lines

Shown under the work area, so they also appear in Present and in print.

- **Lean Canvas:** by Ash Maurya, adapted from the Business Model Canvas (Strategyzer.com), with the Creative Commons BY-SA 3.0 link.
- **Market Gap:** inspired by W. Chan Kim and Renée Mauborgne's work on value curves. Not affiliated with or endorsed by them.

## Catalogue

Framework ids 75 and 76. The server updates the MySQL catalogue when it starts, so there is no database step. "74 frameworks" on the Billing page becomes 76. The marketing site says "72+", which stays true.

## Not in this wave

PDCA, the 7-step path, a licence request to Strategyzer, Design Thinking, OODA, Flywheel.

## Before launch

The owner should have a lawyer look at both new tools and the Lean Canvas credit. This is a design decision, not legal advice.

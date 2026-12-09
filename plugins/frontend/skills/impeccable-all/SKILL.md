---
name: impeccable-all
description: Run impeccable end to end on a page or app - set up its design context, critique and audit it, then work through every recommended fix and finish with polish, committing after each step.
argument-hint: "[page, route or folder; default: the main surfaces]"
disable-model-invocation: true
---

# Impeccable, all of it

Takes a surface from wherever it is to shipped quality in one run, using the `impeccable` skill's own commands. This skill only decides the order and keeps going; each step follows impeccable's reference for that command. Start each command with the Skill tool (`impeccable` with the command as its arguments, e.g. `audit src/pages/pricing`), or, if it isn't offered, read that command's reference from impeccable's skill folder and follow it.

## 1. Scope

The target is the argument. Without one, pick the surfaces that matter most (the landing page and the main app screen, or the pages changed on this branch) and say which in one line. Everything below runs on the same target.

Check the working tree first. If it has uncommitted changes, ask the user to commit or stash them, so every step below can be undone on its own.

## 2. Context

- No `PRODUCT.md`: run `impeccable init`. It asks the user a few questions; this is one of the two points where the run waits for them.
- Code but no `DESIGN.md`: run `impeccable document`, so the later steps refine the existing look instead of inventing one.

If the user asked for a redesign rather than a refinement, stop after this step and run impeccable's new-work flow instead (`impeccable` with the request): a full run on the old look would polish what is being replaced.

## 3. Evaluate

Run `impeccable critique <target>`, then `impeccable audit <target>`. Note both scores. The critique ends with questions for the user: ask them, as it says. That is the second and last point where the run waits.

## 4. Plan

Merge both reports' Recommended Actions into one numbered list, P0 first, then P1, then P2. Write each step as `/impeccable <command> <target>: <what it fixes>`, on one line:

```
1. /impeccable harden src/pages/pricing: error and empty states for the plan picker
2. /impeccable clarify src/pages/pricing: button labels and the refund copy
3. /impeccable adapt src/pages/pricing: table overflows on phones
4. /impeccable polish src/pages/pricing: final pass
```

- One step per command: merge findings that point to the same command.
- Leave out `live` and `generate` (they need the user in the browser), and `overdrive` and `bolder` unless the critique asked for more ambition.
- `polish` is always the last step.

Show the plan, then start on it without waiting, unless the user said to stop after the plan.

## 5. Run every step

Go down the list in order. For each step:

1. Run the command on the target, as its reference says, including looking at the result at the sizes it ships at.
2. Run the project's build, type check or tests if it has them.
3. Commit, with the step as the message (`impeccable harden: plan picker error states`).

Don't pause between steps. Stop only when a step needs a decision only the user can make (new copy claims, removing a feature, a brand change) or a build or check fails and one attempt to fix it doesn't. Then say which step stopped, why, and that rerunning this skill or saying "run the plan" continues from there.

## 6. Check

Run `impeccable critique <target>` and `impeccable audit <target>` again. End with one short summary: the scores before and after, the commits made, and anything left open (findings deferred, questions the user skipped, screens that couldn't be rendered).

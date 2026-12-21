---
title: "Harness Engineering: Same Model, Better Agent"
description: "LangChain took one coding agent from 52.8 to 66.5 percent on a benchmark without touching the model. Everything it changed was the harness: the prompts, tools, loops and checks wrapped around it. What a harness is, what two 2026 studies found when they measured the parts, which popular pieces turned out to do very little, and where to spend your effort first."
date: "2026-12-21"
tags: ["harness-engineering", "ai-agents", "context-engineering", "developer-tools", "ai-engineering"]
category: "engineering"
---

In February 2026, LangChain's coding agent scored 52.8% on Terminal Bench 2.0. Later it scored 66.5%. Same benchmark and the same model, `gpt-5.2-codex`, with its weights untouched.

What changed was everything *around* the model. [Their write-up](https://www.langchain.com/blog/improving-deep-agents-with-harness-engineering/) puts the move at Top 30 to Top 5 on the leaderboard, which is the sort of jump people normally wait for a new model to get.

That surrounding stuff is called the **harness**, and working on it on purpose is **harness engineering**. The name is new. The activity is mostly software engineering, wearing a hi-vis vest.

## What's a harness?

A language model takes in text and produces text. It can't open a file, run a test or remember what it did a minute ago. Left alone, it's a brilliant consultant locked in a room with a letterbox.

The harness is the building around that room. Stripped down, it's a loop:

```python
def run_agent(task, model, tools, max_steps=50):
    history = [SYSTEM_PROMPT, task]

    for _ in range(max_steps):
        reply = model(fit_to_window(history), tools)
        history.append(reply)

        if not reply.tool_calls:
            problems = verify(task)
            if not problems:
                return reply
            history.append(f"Not finished yet: {problems}")
            continue

        for call in reply.tool_calls:
            history.append(run_tool(call))

    raise RuntimeError("Out of steps")
```

About twenty lines, and nearly every one is a decision. What goes in the system prompt? Which tools exist? What does `fit_to_window` throw away? Who decides the work is finished? The model answers none of those. You do, or your framework did it for you and hoped you wouldn't ask.

![A central box labelled model sits inside a larger frame labelled harness. Around the model are five parts: instructions, tools, context management, verification and limits. An arrow loops from the model to the tools and back through context management, and a separate exit arrow passes through verification before reaching done.](/writing/harness-anatomy.svg "The model picks the next step. The harness decides what it sees, what it can do and when it's allowed to stop.")

## What the studies found

A leaderboard story is fun, but it's one team and one benchmark. Two preprints from this autumn tried to measure harnesses with the model held still.

### Running out of context is the big killer

[An empirical study](https://arxiv.org/abs/2609.20804) by Fan and colleagues built a simple harness, then switched parts on and off across four models and 176 settings. Here's success on SWE-bench Verified, with context management off and on:

| Model | 32K window, off | 32K window, on | 128K window, off | 128K window, on |
|---|---|---|---|---|
| Nemotron-3 30B | 9.4% | 21.2% | 24.8% | 25.2% |
| Nemotron-3 120B | 11.4% | 42.2% | 40.2% | 44.0% |
| Nemotron-3 550B | 6.4% | 55.6% | 59.8% | 65.8% |
| Mistral-Medium-3.5 | 12.6% | 63.8% | 67.4% | 68.6% |

Read the 550B row again. With a small window and no context management, the giant scored *lower* than the 30B model. All that intelligence, and it died because its notebook was full.

At 128K the gap mostly closes. The authors say most of the benefit comes from preventing overflow failures, so this is about survival more than sharper thinking.

[A second paper](https://arxiv.org/abs/2608.26218), by Sydney Lewis, points the same way. It used simple mechanical rules: shorten old tool results as the window fills, nudge the agent when it repeats itself, and block some unsafe commands. No AI summaries. On 169 SWE-bench Verified tasks with a tight window, complete solutions went from **43 to 72**. With a very large window, the advantage on that benchmark disappeared. (Lewis built the harness being tested, and says so.)

![Success rates for the Nemotron-3 550B model on SWE-bench Verified. With a 32K window, success is 6.4 percent without context management and 55.6 percent with it. With a 128K window, success is 59.8 percent without and 65.8 percent with it.](/writing/harness-context-effect.svg "Same 550B model in all four bars. Context management is a rescue at 32K and a modest bonus at 128K. Data: Fan et al., 2026.")

### Cheap tricks first, clever tricks second

The Fan study's most efficient strategy was staged. First remove stale tool output using plain rules, and only then ask a model to summarise what's left. That 900-line test log from forty steps ago doesn't need a thoughtful précis. It needs the bin.

The study also tried letting agents *recall* things that had been trimmed. Lovely idea, and I'd have bet on it. The models rarely used it and accuracy didn't improve.

### Good advice depends on the model

This is where the "ten rules for a perfect agent" posts come unstuck. At 128K:

- **Planning** helped the 30B model a lot: 25.2% with it, 13.6% without. The 550B model did about as well without it, at 67.8% against 65.8%.
- **Purpose-built tools** helped Mistral hugely: 68.6%, against 45.4% with only a shell. The 550B Nemotron went the other way and scored *better* with just bash, 69.4% against 65.8%.

![Success rates at a 128K window with a harness part on and off. Planning lifts Nemotron 30B from 13.6 to 25.2 percent, but Nemotron 550B scores 65.8 with it and 67.8 without. Purpose-built tools lift Mistral from 45.4 to 68.6 percent, but Nemotron 550B scores 65.8 with them and 69.4 with only a shell.](/writing/harness-model-dependence.svg "The same two parts help one model a lot and do nothing useful for another. Data: Fan et al., 2026.")

A crutch for one model is a tripping hazard for another. Harness parts are bets on what a model can't do by itself, and those bets expire. When you upgrade the model, try *removing* things.

## What LangChain changed

Their most common failure will be familiar to anyone who has reviewed a pull request. The agent wrote a solution, re-read its own code, decided it looked fine and stopped. No tests. We've built a machine in our own image.

The fixes were pleasantly dull:

- **A checkpoint at the exit.** When the agent tries to finish, the harness steps in and makes it verify against the task first.
- **A map at the start.** The harness inspects the directory and available tools, so the agent doesn't spend its first ten steps wandering around looking for Python.
- **Loop detection.** After several edits to the same file, it gets told to reconsider its approach. Everyone needs a friend like this.
- **Time warnings**, because agents have no sense of a deadline. (No comment.)
- **Uneven thinking.** Maximum reasoning everywhere scored just 53.9%, because runs timed out. Spending more on planning and checking, and less in the middle, was part of the 66.5% setup.

They didn't publish a score for each fix alone, so we can't say which one did the heavy lifting. They also warn about overfitting to the benchmark, which is a fair warning for the rest of us.

## Where I'd start

### 1. Make "done" mean something

Don't accept the model's word for it. Run the tests, the type checker and the linter, and feed failures back. If you use Claude Code, [hooks](/writing/claude-code-hooks-i-built) are a natural home for this. Keep it quiet on success and specific on failure:

```python
import subprocess

CHECKS = [["npm", "run", "lint"], ["npm", "test"]]

def verify(_task):
    for cmd in CHECKS:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        if result.returncode != 0:
            output = result.stdout + result.stderr
            return f"{' '.join(cmd)} failed:\n{output[-3000:]}"
    return None
```

One warning: an agent told to make tests pass may do so by deleting the tests. Check the diff for that.

### 2. Trim old tool output

Keep the latest few results in full and shorten the rest, leaving a note that says what was cut. More on this in [context engineering](/writing/context-engineering-beyond-prompts).

### 3. Catch loops

Same command, same failure, third time? Interrupt. After a few more, stop the run and tell a human.

### 4. Turn failures into rules

When the agent does something daft twice, add a line to `AGENTS.md` or, better, a check that makes it impossible. Addy Osmani's [post on harnesses](https://addyosmani.com/blog/agent-harness-engineering/) makes this case well: a good harness is shaped by your own history of failures. A 600-line rules file copied from a stranger is shaped by theirs.

### 5. Measure before you decorate

Collect 20 to 30 real tasks from your own repo with checks that can pass or fail. Change one thing, then run them more than once, because agents are noisy and a single good run proves you had a good run. Record cost alongside success, and read cost carefully. In the Fan study, the 550B model at 32K cost $0.26 per task without context management and $1.45 with it. The cheap version was cheap because it kept dying early.

## So does the model still matter?

Yes, a lot. At 128K with the full harness, the 30B model got 25.2% and the 550B got 65.8%. No arrangement of prompts and hooks in that study closed a gap like that.

But you can't improve the model on a Tuesday afternoon. You *can* fix the harness on a Tuesday afternoon, and it's made of things backend engineers already know: timeouts, retries, validation, state and logs. If you've been wondering how to [get into AI engineering](/writing/breaking-into-ai-engineering-from-backend), this door is wide open.

It also changes how to read benchmark scores. "Model X gets 66%" really means model X, in somebody's harness, with somebody's settings. Yours will differ.

## The takeaway

A coding agent is a model plus a harness, and the harness decides what the model sees, what it can do and when it's finished. LangChain gained 13.7 points on Terminal Bench 2.0 by changing only that part. Two 2026 preprints add the detail: context management matters most when the window is tight, mostly because it stops runs from dying, while planning and specialised tools help some models and do little for others.

So start with the boring parts. Make the agent prove its work with real checks, trim stale tool output, stop loops, and turn repeated failures into rules. Test each change on tasks from your own repo, and when you upgrade the model, see which parts you can take away.

Next time your agent does something baffling, look at what it could see at that moment before you blame the model. Quite often it was doing its best with a full notebook and nobody checking its homework.

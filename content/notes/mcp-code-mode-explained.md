---
title: "Code Mode: Your Agent Should Stop Calling Tools and Start Writing Scripts"
description: "Connect enough MCP servers and your agent burns its context reading tool manuals before it does any work. Code mode fixes that by letting the model write a small program against your tools instead of calling them one at a time. How it works, what a November 2026 study found when it measured it (70 to 90 percent fewer tokens), the one detail that can sink it, and why the sandbox isn't optional."
date: "2026-12-21"
tags: ["mcp", "ai-agents", "llm", "context-engineering", "ai-engineering"]
category: "engineering"
---

Imagine asking someone to copy a meeting transcript from one app to another, with one rule: they must read the whole thing aloud, then retype it from memory.

That's roughly how an AI agent does it with ordinary tool calls. It calls `getDocument`, the full transcript lands in the model's context, and then the model writes the full transcript back out, token by token, as the argument to `updateRecord`. You pay for it on the way in and again on the way out, and somewhere around minute forty of the meeting it may paraphrase a bit.

The model is acting as a very expensive clipboard. **Code mode** gives it an actual clipboard.

## Two bills you're already paying

If you've [connected an agent to MCP servers](/writing/mcp-for-backend-engineers), there are two costs hiding in the plumbing.

**The manual.** Every tool comes with a name, a description and a schema, and in the plain setup they're all loaded before the model reads your question. Cloudflare has the extreme case: its API has over 2,500 endpoints, and it [estimates](https://blog.cloudflare.com/code-mode-mcp/) that an equivalent MCP server without code mode would take 1.17 million tokens. That's more than many models can hold, spent entirely on the instruction booklet.

**The middleman.** Every intermediate result passes through the model, even when the model has nothing to add. Fetch 10,000 rows to find five and the model gets to read all 10,000.

## The idea

Rather than offering the model a wall of tools, offer it a code API and somewhere to run code. The model writes a script. The script calls the tools. Only what the script prints comes back.

Here's the transcript job:

```typescript
const doc = await drive.getDocument({ id: "abc123" });

await crm.updateRecord({
  id: "lead-42",
  data: { notes: doc.content },
});

console.log(`Copied ${doc.content.length} characters`);
```

The transcript travels from one system to the other through a variable. The model sees one line saying it worked. It never reads the meeting, which puts it ahead of most attendees.

Filtering works the same way:

```typescript
const rows = await sheets.getRows({ id: "orders-2026" });
const stuck = rows.filter(
  (r) => r.status === "pending" && r.ageDays > 30,
);

console.log(stuck.length, stuck.slice(0, 5));
```

Loops, conditions and joins come free, because it's a programming language and we solved those a while ago.

![Two diagrams of the same task. With direct tool calls, the document goes from Drive into the model's context and is then written out again to the CRM, so it passes through the model twice. With code mode, the model sends a short script to a sandbox, the document moves from Drive to the CRM inside the sandbox, and only a one-line result returns to the model.](/writing/code-mode-data-path.svg "The document takes the same trip either way. The question is whether it has to pass through the model.")

## Finding tools without reading all of them

Code fixes the middleman. The manual needs one more step: let the model look tools up.

Anthropic's [write-up](https://www.anthropic.com/engineering/code-execution-with-mcp) lays tools out as files in folders, so the agent lists a directory and opens only what it needs. Cloudflare's server-side version exposes exactly two tools, `search()` and `execute()`. The model searches the API spec with code, then calls what it found with more code. The whole footprint is around 1,000 tokens for those 2,500 endpoints.

It's the difference between memorising the phone book and owning one.

## Does it work, or does it just demo well?

The famous figure is Anthropic's: 150,000 tokens down to 2,000, a 98.7% saving. It's a worked example of a favourable task, so please don't put it in a budget spreadsheet.

A better source is a [preprint from November 2026](https://arxiv.org/abs/2611.19123) by Abhishek Rai, which wrote down its hypotheses before running the main test. It compares plain MCP with code mode across three open models, using a mock setup of 12 servers and 42 tools. Per task:

| Agent model | Plain MCP: success | Code mode: success | Plain MCP: tokens | Code mode: tokens |
|---|---|---|---|---|
| Qwen3.8-27B | 85.7% | 99.2% | 26,602 | 4,362 |
| Gemma-4-26B | 86.6% | 89.1% | 16,779 | 5,112 |
| Nemotron-3-Nano-30B | 36.1% | 55.5% | 74,608 | 7,553 |

Token use fell by 70 to 90 percent, with success no lower in any row. The author's combined score, which weighs success against tokens and time, improved clearly for Qwen and Nemotron. For Gemma the gain wasn't statistically significant, and its median run was slightly *slower*, 6.4 seconds against 5.7.

It's one author, one machine, 119 test tasks and a pretend world. I'd trust the direction and measure the size myself.

![Horizontal bars of average tokens per task for three models. Qwen drops from 26,602 with plain MCP to 4,362 with code mode, Gemma from 16,779 to 5,112, and Nemotron from 74,608 to 7,553.](/writing/code-mode-token-study.svg "Average tokens per task in Rai's November 2026 study: 42 tools, 119 test tasks per model.")

## The detail that sinks it: say what comes back

This is my favourite finding in the paper, because it's so ordinary.

Tool definitions are usually careful about inputs and vague about outputs. With direct calls that's survivable, since the model sees the result before its next move. In code mode it has to write `rows.filter(r => r.status === ...)` *before* it has seen a single row. If your docs say the tool returns "an object", the model guesses. Is it `status` or `state`? A list, or a list inside `data` inside `results`, as is tradition?

The study tested this by removing its hand-written notes about return shapes. Success dropped by **22.7 points** for Gemma and **39.5 points** for Nemotron. Qwen barely noticed, losing 1.7.

For Gemma and Nemotron, those notes mattered more than adding a clever tool-picking model in front. So before you build anything fancy, do this:

```typescript
/**
 * List orders for a customer, newest first.
 * Returns at most 100 orders. An empty array means no orders.
 */
declare function listOrders(input: { customerId: string }): Promise<
  Array<{
    id: string;
    status: "pending" | "paid" | "shipped";
    totalCents: number;
    createdAt: string; // ISO 8601, UTC
  }>
>;
```

MCP lets a tool declare an output schema. Fill it in. It's documentation, the vegetable of software engineering, and once again it turns out to be good for you.

## You are now running code written by a language model

Let's say that slowly. The model reads untrusted documents, then writes a program, and you execute it. If one of those documents contains [instructions of its own](/writing/prompt-injection-and-agent-security), the attacker is one step away from having a programming language on your infrastructure.

So the sandbox carries the whole design:

- **No open network.** Scripts reach your tools and nothing else. In [Cloudflare's version](https://blog.cloudflare.com/code-mode/), a general `fetch()` simply throws.
- **No credentials inside.** The script calls `crm.updateRecord()`, and something *outside* the sandbox attaches the token. Code can't leak a key it never had.
- **Hard limits.** Cap time, memory, output size and number of tool calls. Models write infinite loops too. They learned from us.
- **A fresh environment per run**, so nothing lingers.
- **Permissions on the tool side.** Hiding the token doesn't stop a script from *using* the tool. If `deleteCustomer` is reachable, assume it'll be called, possibly in a loop.

![A generated script runs inside a sandbox boundary. Its calls go to a tool broker outside the boundary, which checks permission, attaches the token and calls the real API. A direct arrow from the script to the open internet is blocked, in danger colour. The token is shown only in the broker.](/writing/code-mode-sandbox-boundary.svg "The script can ask for things. Only the broker outside the sandbox holds the keys, and it's allowed to refuse.")

That last one deserves extra attention. With direct calls, a person might approve each action. A script can take fifty actions on one approval. Keep reads easy, and make destructive calls stop and ask from outside the script.

For how strong the walls should be, I've compared containers, gVisor and microVMs in [the sandboxing post](/writing/ai-agent-sandboxing-microvms).

## When to skip it

Code mode is extra infrastructure, and it needs a reason to exist.

**Stay with direct calls** if you've got a handful of tools, small results and mostly single-step tasks. Looking up one order doesn't need a runtime. The same goes if every action needs human approval, or if you can't run a proper sandbox.

**Reach for code mode** when tool definitions eat a serious share of your context, when tasks chain several calls, or when big results get filtered down to small answers.

You can also mix them, with direct calls for the few common tools and code for the long tail.

## Try it this week

### 1. Measure one real trace

Add up two things: tokens spent on tool definitions, and tokens spent on results the model merely passed along. If they're a small slice, close the tab and enjoy your afternoon.

### 2. Write down your return types

Do this even if you never adopt code mode. It helps either way.

### 3. Start with read-only tools

Put a sandbox behind `search` and `execute`, and leave anything destructive out of reach.

### 4. Run the same tasks both ways

Compare success, tokens and time on your own work before moving anything important across.

## The takeaway

With ordinary tool calls, every tool definition and every intermediate result passes through the model. Code mode moves that work into a script. The model looks up the tools it needs, writes a short program, and sees only what the program prints. In the best study I found, that cut token use by 70 to 90 percent on three models without lowering success, though it's one preprint in a simulated setup and one of those models gained little beyond the tokens.

Two details decide whether it works for you. The model has to know what each tool *returns*, since it writes code before seeing any data. And the script has to run somewhere with no open network, no credentials and firm limits, because you're executing a program written by something that reads untrusted text for a living.

If your agent has five tools and small results, leave it alone. If it spends most of its context reading manuals and carrying data between systems, hand it an editor. It had already read most of the code on the internet anyway.

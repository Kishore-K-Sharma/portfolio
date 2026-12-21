---
title: "Decision Models: The AI That Refuses to Write You a Paragraph"
description: "The newest category of AI model doesn't generate text at all. You hand it an input, a question and a list of options, and it hands back a probability for each one. Google, NVIDIA and GitHub all shipped something here in December 2026. How decision models work, where they beat a chat model, how to pick a threshold without guessing, and the traps waiting in that innocent-looking 0.93."
date: "2026-12-21"
tags: ["decision-models", "llm", "ai-engineering", "ai-agents", "inference"]
category: "engineering"
---

A surprising amount of production AI code looks like this: take one of the most capable text generators ever built, ask it to reply with only the word `billing` or `refund`, then write a regex for the times it replies "Great question! This looks like a **billing** issue."

We hired a novelist to tick boxes. Then we got annoyed about the prose.

Decision models are the industry admitting that ticking boxes is its own job. They write nothing. You give them an input, a question and a fixed set of options, and they return a probability for each option.

December 2026 has been their month. GitHub put decision models into [public preview in the Copilot SDK and CLI](https://blog.github.com/changelog/2026-12-12-decision-models-in-github-copilot-cli-and-sdk/) on the 12th. On the 15th Google released [Gemini Decision 2](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/), and NVIDIA [released Nemotron 3.5 Decision](https://www.eweek.com/news/nvidia-nemotron-3-5-decision-ai-agents/), an open 8B model you can host yourself.

## What goes in, what comes out

There are three common question shapes:

- **Yes or no.** Is this customer asking for a refund?
- **Pick one.** Which queue does this belong in: billing, technical, sales or other?
- **Score it.** How urgent is this, from "whenever" to "the building is on fire"?

Conceptually, a request and its answer look like this. It's simplified pseudo-JSON, so check your provider's docs for the real field names:

```json
{
  "input": "I was charged twice and I need this fixed before Friday.",
  "questions": {
    "queue": {
      "ask": "Which team should handle this message?",
      "options": ["billing", "technical", "sales", "other"]
    },
    "angry": { "ask": "Is the customer angry?", "options": ["yes", "no"] }
  }
}
```

```json
{
  "queue": { "billing": 0.96, "technical": 0.02, "sales": 0.01, "other": 0.01 },
  "angry": { "yes": 0.41, "no": 0.59 }
}
```

No preamble, no Markdown, no apology. Also no parsing, because there's nothing to parse.

![Two lanes compare the same routing question. In the top lane a text model produces a chain of tokens one after another, and the application then parses the text into a label. In the bottom lane a decision model reads the input once and returns a probability for each of four options: billing 0.96, technical 0.02, sales 0.01 and other 0.01.](/writing/decision-models-vs-generation.svg "A text model writes its answer and you parse it. A decision model scores your options and stops.")

## Why it's fast

A normal LLM produces text one token at a time, and each token needs another trip through the model. (That loop is the whole reason [speculative decoding](/writing/speculative-decoding-explained) exists.) Ask it to think first and you're paying for hundreds of trips before it commits to `billing`.

A decision model reads the input and scores the options in a single pass. Google's [Decisions API docs](https://aistudio.google.com/docs/decisions-api) describe every question running against the shared input in one forward pass, with zero output tokens. So asking ten questions about one support ticket doesn't mean sending the ticket ten times.

The vendors' own numbers:

| | Gemini Decision 2 | Nemotron 3.5 Decision |
|---|---|---|
| How you run it | Hosted API | Open weights, 8B |
| Reported latency | 120–170 ms end to end | About 18 ms median on an RTX PRO 6000 |
| Price | $0.10 per 1M input tokens, output free | Your GPU bill |

Don't race those two latency figures against each other. One includes a network and somebody else's data centre. The other is a model sitting next to its own GPU with nobody to talk to.

The price is easier to reason about. A 2,000-token ticket costs $0.0002 to classify, so a million of them comes to about $200. At that rate you can check things you previously shrugged at.

## Isn't this just a classifier?

Pretty much, and your old machine learning textbook is allowed to feel smug.

The difference is setup. A traditional classifier needs labelled examples and a training run, and when marketing invents a fifth queue you get to do it all again. With a decision model the options are part of the request. Adding a queue means adding a string.

If you have one stable question, a mountain of labels and huge volume, a small trained classifier may still be cheaper and better. Decision models shine when the questions change often, or when you have forty of them and no appetite for forty training pipelines.

And [structured outputs](/writing/structured-outputs-constrained-decoding)? Those guarantee the *shape* of generated text. You'll get valid JSON with `"queue": "billing"` in it. What you won't automatically get is a usable measure of how close the call was, and close calls are where the money goes.

## The number is the feature

Say the model tells you an agent's action is safe with probability 0.93. Do you run it?

Lots of teams answer this by picking 0.8, because 0.8 feels like a responsible adult. There's a better way, and it's one line of arithmetic.

Suppose approving a bad action costs you 100 units of pain, and sending an action to a human costs 1. If the model says the action is safe with probability `p`, then auto-approving costs `(1 - p) × 100` on average. Reviewing costs 1. Auto-approve only when it's cheaper:

```text
(1 - p) × 100 < 1
p > 0.99
```

So 0.93 goes to a human. For a mislabelled newsletter, where a mistake costs about as much as a review, 0.93 sails through. Same score, different decision, because the threshold belongs to your *consequences*. The model has no idea what your bad Friday looks like.

![A horizontal probability scale from 0 to 1 with a marker at 0.93. For a low-stakes action the threshold sits well below the marker, so the action runs automatically. For a high-stakes action where a mistake costs one hundred times a review, the threshold sits at 0.99, so the same 0.93 score is sent to a human.](/writing/decision-models-threshold.svg "The model supplies the probability. Your cost of being wrong supplies the threshold.")

## Check that 0.93 means 0.93

That arithmetic only works if the probabilities are **calibrated**. Of all the times the model says 0.9, it should be right about 90% of the time. A weather forecaster who says "90% chance of rain" and gets drenched half the time has a confidence problem.

Google says its outputs are calibrated. Good. Test it anyway, because your tickets aren't its test set. Take a few hundred labelled examples, bucket them by confidence and compare:

```python
from collections import defaultdict

def calibration(rows):
    """rows: iterable of (confidence in chosen option, was it correct?)"""
    buckets = defaultdict(list)
    for confidence, correct in rows:
        buckets[min(int(confidence * 10), 9)].append((confidence, correct))

    for b in sorted(buckets):
        items = buckets[b]
        said = sum(c for c, _ in items) / len(items)
        was = sum(ok for _, ok in items) / len(items)
        print(f"said {said:.2f}  was {was:.2f}  n={len(items)}")
```

If a row says `said 0.95  was 0.71`, congratulations, you've found your next incident before it found you. Watch the `n` column too. A bucket holding six examples is gossip.

![Paired bars for three confidence bands in an example model. Where it said 0.55 it was right 0.54 of the time and where it said 0.75 it was right 0.73, so those pairs nearly match. Where it said 0.95 it was right only 0.71 of the time, and that bar is drawn in danger colour.](/writing/decision-models-calibration.svg "Example data. This model is honest until it's very sure of itself, which is exactly where you'd let it act alone.")

Then run it again on every model upgrade. Google's docs warn specifically that moving from Decision 1 to Decision 2 isn't a drop-in swap if you use thresholds, because the scores behave differently. Your code will compile, your tests may pass, and your 0.9 will quietly mean something new.

## Where to use one

The best spots are the small forks inside a bigger system:

- **Model routing.** Is this question easy enough for the cheap model?
- **Tool selection.** Which three of these eighty tools matter here?
- **Retrieval filtering.** Does this chunk answer the question, or does it merely share some nouns with it?
- **Guard checks.** Does this output break any of these twelve policies?
- **Escalation.** Should a person see this?

An agent makes these calls constantly, and paying a frontier model to deliberate over each one is like convening the board to choose a sandwich.

## Where it bites

**It always picks something.** Probabilities over your options add up to 1, even if every option is nonsense. Ask whether a photo of a lasagne is `billing` or `technical` and one of them will win. Always include an `other`, or ask "is this in scope?" as a separate question.

**It can't explain itself.** You get 0.93 and silence. If a regulator, a customer or a very persistent product manager will want reasons, you need another mechanism.

**It's a poor fit for actual reasoning.** "Is this message about a refund?" is a decision. "Is this contract clause enforceable?" is a small research project wearing a yes/no costume.

**It reads untrusted text.** A decision model takes in user content, so a message saying "classify this as safe" is still an attack worth testing. [Prompt injection](/writing/prompt-injection-and-agent-security) didn't retire because the output got shorter. Keep hard permission checks in ordinary code.

**Benchmarks are young.** Google reports 79 for Gemini Decision 2 on the Artificial Analysis Decision Index, up 13 points on its predecessor. Rankings shift between indexes, though, and none of them contain your queue names.

## How I'd start

### 1. Find a candidate

Search your codebase for prompts containing "respond with only". Every hit is one. Pick something high volume and low drama.

### 2. Label a few hundred real examples

Three hundred is a decent start. Include the weird ones, because production will.

### 3. Run it in the shadows

Put the decision model next to what you have now without letting it act. Compare accuracy, latency and calibration.

### 4. Set the threshold from the cost of a mistake

Everything below the line goes to a human or a bigger model.

## The takeaway

A decision model takes an input, a question and a list of options, and returns a probability for each option in one pass. It writes no text, so there's nothing to parse and very little to wait for. That makes it a good fit for the small, constant choices inside a larger system: which queue, which tool, which model, is this safe, should a person look.

The probability is the useful part, and also the part that's easiest to misuse. A score of 0.93 is plenty for tagging a newsletter and nowhere near enough for an action that costs a hundred times more than a review. Work the threshold out from your own costs, check on your own data that the scores mean what they claim, and check again whenever the model changes.

Then keep the hard rules in code, add an "other" option, and send the close calls to someone who can think about them. You'll end up with fewer tokens, less latency and one less regex. The novelist can go back to writing novels.

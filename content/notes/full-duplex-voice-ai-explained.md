---
title: "Full-Duplex Voice AI: Finally, a Bot You Can Interrupt"
description: "Most voice bots work like a walkie-talkie: you talk, you stop, you wait, it talks. Full-duplex models listen and speak at the same time, and OpenAI's GPT-Live-1.2, released on 18 December, added live video to the mix. How the old three-model pipeline works, where the awkward pause comes from, what full duplex changes, what it costs per minute, and how to choose between the two."
date: "2026-12-21"
tags: ["voice-ai", "real-time", "ai-engineering", "webrtc", "llm"]
category: "engineering"
---

You know the moment. You're on the phone with a voice bot, you pause to find your order number, and it decides you've finished. It starts talking. You start talking. You both stop. You both say "sorry, go ahead".

The bot isn't rude. It's built like a walkie-talkie, where only one side can talk at a time and somebody has to guess when "over" happened.

**Full-duplex** voice models drop that rule. They listen while they speak, the way a phone call works. OpenAI released [GPT-Live-1.2](https://openai.com/index/introducing-gpt-live-1-2) on 18 December, a full-duplex model that can now watch live video too. It's a good excuse to look at why talking to computers has been so awkward, and what changes.

## The old way: three models in a trench coat

Most voice bots are a pipeline:

1. **Speech to text** turns your audio into words.
2. **A language model** reads the words and writes a reply.
3. **Text to speech** reads the reply aloud.

In front sits a fourth, smaller piece called **voice activity detection** (VAD), which decides whether you're speaking. It's the least glamorous part, and it's responsible for most of the awkwardness.

![Two diagrams. The pipeline on top runs from caller audio through a voice detector, speech to text, a language model and text to speech, then back to the caller, one stage after another. The full-duplex version below shows a single model with two parallel audio streams, one coming in from the caller and one going out, both running at the same time.](/writing/full-duplex-vs-pipeline.svg "A pipeline takes turns because its parts do. A full-duplex model has both streams open all the time.")

This design has real strengths. You can swap any part, read the text in the middle, and use whichever language model you like. It has two weaknesses.

**It drops everything except the words.** "Fine." and "*Fine.*" become the same four letters. Anyone who has been in a relationship can see the problem.

**It waits.** That deserves its own section.

## Where the pause comes from

How does a pipeline know you've finished? It waits for silence. Too short and it interrupts you mid-thought. Too long and every reply feels like a satellite interview.

Here's an example budget. These are round numbers I picked to show the shape, so measure your own:

| Stage | Example time |
|---|---|
| Wait for silence, to be sure you're done | 500 ms |
| Finish the transcript | 100 ms |
| Language model produces its first words | 400 ms |
| Speech synthesis produces its first audio | 150 ms |
| **Before you hear anything** | **1,150 ms** |

The largest item is *waiting to see if you'll say anything else*. You can buy faster models for the rest. You can't buy your way out of that one, because the system is guessing about the future.

![A horizontal timeline of an example 1,150 millisecond delay after the caller stops speaking. Waiting for silence takes 500 milliseconds in danger colour, finishing the transcript 100, the first words from the language model 400, and the first audio 150. A note says the numbers are illustrative.](/writing/full-duplex-latency-budget.svg "Illustrative numbers. The biggest block isn't computation. It's the system waiting to be sure you've finished.")

## What full duplex changes

A full-duplex model handles the incoming and outgoing audio together, continuously. There's no moment when it stops listening in order to speak.

OpenAI hasn't published how GPT-Live works inside, so the best public explanation is [Moshi](https://arxiv.org/abs/2410.00037), a 2024 research model from Kyutai. Three of its ideas are worth knowing:

- **Audio as tokens.** A neural codec compresses sound into small tokens, so a transformer can predict audio much as it predicts text.
- **Two parallel streams.** One for the user, one for itself. Every small time step covers both, so overlapping speech, "mm-hm" and interruptions are ordinary data and not error conditions.
- **An inner monologue.** The model predicts text just ahead of its own audio, which helps it make sense while talking. A skill many of us are still developing.

The authors report a theoretical latency of 160 ms, and about 200 ms in practice.

Silence also stops being a trigger. The model is always predicting its next slice of audio, and most of the time that prediction is "stay quiet". When to speak becomes something it learned, where a pipeline has a timer.

## Interruptions, and the bug everyone ships

Interrupting a bot is called **barge-in**. In a pipeline you build it yourself, and there's a mistake waiting for you.

Text is generated faster than it's spoken. By the time the caller cuts in, the model may have written four sentences while the caller heard one. If you save all four in the history, the bot believes it told them about the cancellation fee. It did not.

So on every interruption, stop the audio, cancel the generation, and record only what was *heard*:

```typescript
type SpokenWord = { text: string; endMs: number };

function onBargeIn(call: Call, words: SpokenWord[], playedMs: number) {
  call.player.stop();
  call.generation.abort();

  const heard = words
    .filter((word) => word.endMs <= playedMs)
    .map((word) => word.text)
    .join(" ");

  call.history.push({
    role: "assistant",
    content: `${heard} [interrupted by caller]`,
  });
}
```

A full-duplex model takes over much of the timing. You still have to deal with anything it *started*. If the caller says "actually, don't cancel it" while your cancel request is in flight, no amount of conversational grace will save you. Make those actions confirmable, and [idempotent](/writing/idempotency-without-a-database) while you're there.

## What it costs, and what it doesn't fix

[OpenAI's listed prices](https://developers.openai.com/api/docs/models/gpt-live-1.2) for GPT-Live-1.2 are **$0.05 per minute** of active audio, **$0.07** with video and **$0.02** on standby. Ten thousand five-minute calls is 50,000 minutes, so about **$2,500**. Backend models and tools are billed on top.

Some limits to plan for:

- **It can be wrong, smoothly.** OpenAI says the model may miss quick movements, misread small text or claim you finished a step you skipped. A fluent voice makes errors more convincing.
- **It's harder to inspect.** A pipeline has text at every joint. With speech-to-speech, keep transcripts and tool logs, or debugging becomes listening to calls all afternoon.
- **You're tied to one provider's model.** You can't replace just the voice or just the brain.
- **It doesn't know your business.** GPT-Live can hand harder work to a backend model. The lookup still takes as long as your slowest endpoint.

## How to choose and build

### 1. Pick by the conversation

Tutoring, coaching, live help and anything with natural back-and-forth suits full duplex. Appointment reminders, phone menus and strict scripts are fine as a pipeline, which is easier to test and control.

### 2. Tune how eager it is

GPT-Live has a `speech_eagerness` setting. OpenAI suggests `low` when callers pause between groups of digits, such as in an order number, and `high` for quick exchanges. That one setting fixes the scene at the top of this post. It's fixed at session start, so decide before the call begins.

### 3. Use WebRTC from browsers and phones

Real-time audio over a flaky mobile connection needs to cope with lost packets, jitter and echo. WebRTC was built for that. Without echo cancellation, a full-duplex bot can hear itself through the speaker and politely interrupt itself. WebSockets are fine between servers, and I've compared other options in [WebTransport vs WebSockets](/writing/webtransport-vs-websockets).

### 4. Cover slow lookups

If a tool takes three seconds, have the bot say "let me check that". Silence on a phone call sounds exactly like a dropped line.

### 5. Confirm what matters

Read back names, amounts and dates before acting. Speech is a lossy format, and "fifteen" and "fifty" have been ruining days since long before AI.

### 6. Test with real mess

Use recordings with background noise, accents, long pauses, two people talking and a dog. Measure the time from the end of speech to first audio, how often the bot cuts people off, and whether the task was completed. Look at the slowest 5% of calls as well as the average, because those are the ones people complain about.

![A comparison of pipeline and full duplex on five questions. Pipeline wins on swapping parts, reading text at every step and strict scripts. Full duplex wins on natural interruptions and on keeping tone of voice.](/writing/full-duplex-choosing.svg "Full duplex wins on conversation. The pipeline wins on control. Decide which one your callers will notice.")

## The takeaway

Traditional voice bots chain three models together and take turns, so they have to guess when you've finished by waiting for silence. That guess causes most of the awkwardness: wait too little and the bot interrupts, wait too long and it feels slow. Full-duplex models keep both audio streams open and learn when to speak, which makes pauses, overlaps and interruptions a normal part of the conversation.

It isn't an automatic upgrade. A pipeline gives you text at every step, parts you can swap and tighter control, and for a simple scripted call that's worth more than charm. Full duplex earns its place when the conversation itself is the product.

Whichever you choose, the backend rules don't change. Record what the caller actually heard, confirm anything that matters, make actions safe to repeat, and measure the slow calls. A bot you can interrupt is lovely. A bot that listens when you say "wait, don't cancel that" is the one people will thank you for.

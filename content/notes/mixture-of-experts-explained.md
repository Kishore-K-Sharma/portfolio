---
title: "Mixture of Experts: Why a 422B Model Only Uses 24B at a Time"
description: "Mistral 5 Flash has 422 billion parameters and uses about 24 billion of them for any given token. That isn't a bug, it's mixture of experts, the design behind DeepSeek-V3, Mixtral and a growing share of open models. How the router works, why the 'experts' aren't experts in anything you'd recognise, why you still need memory for all of them, and how to read a model card without buying the wrong GPU."
date: "2026-12-21"
tags: ["llm", "ai-engineering", "mixture-of-experts", "inference", "performance"]
category: "engineering"
---

On 17 December, Mistral released [Mistral 5 Flash](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview) as an open-weight preview. The model card lists 422.1 billion parameters. It also lists 24.1 billion parameters.

Both are correct. The first is how many the model has. The second is how many it uses for each token. The other 94% sit in very expensive memory and wait to be asked.

That design is called **mixture of experts**, or MoE. If you've ever worked somewhere with 400 people on the org chart and 24 in the meeting, you already understand most of it.

## The problem it solves

In a normal "dense" model, every token passes through every parameter. Want a smarter model? Add parameters. Now every token costs more, including the easy ones. The model applies its entire brain to the word "the".

MoE splits the two things that used to be welded together: **how much a model can store** and **how much work it does per token**. You can grow the first a lot while growing the second only a little.

| Model | Total parameters | Used per token | Share used |
|---|---|---|---|
| [Mixtral 8x7B](https://arxiv.org/abs/2401.04088) | 47B | 13B | 28% |
| [DeepSeek-V3](https://arxiv.org/abs/2412.19437) | 671B | 37B | 5.5% |
| [Mistral 5 Nano](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) | 95.2B | 6.7B | 7% |
| Mistral 5 Flash | 422.1B | 24.1B | 5.7% |

## How the router picks

A transformer is a stack of layers, and each layer has a feed-forward block that holds a big share of the parameters. MoE replaces that one block with many smaller ones, the **experts**, and puts a small **router** in front.

For each token, at each MoE layer, the router:

1. Scores every expert for this token.
2. Keeps the top few.
3. Runs the token through only those.
4. Adds their outputs together, weighted by score.

Mixtral has 8 experts per layer and picks 2. Mistral 5 Flash has 512 and picks 10, plus one shared expert that every token visits.

Here's the core in a few lines of NumPy:

```python
import numpy as np

def moe_layer(token, router, experts, k=2):
    scores = router @ token               # one score per expert
    top = np.argsort(scores)[-k:]         # keep the best k

    weights = np.exp(scores[top] - scores[top].max())
    weights /= weights.sum()              # softmax over the winners

    return sum(w * experts[i](token) for w, i in zip(weights, top))
```

Real versions process tokens in batches and spread the experts over many GPUs, which is where the engineering gets sweaty. The idea fits in a tweet, though.

![A token enters a router, which scores eight experts. Two of the eight, experts 2 and 7, are selected in accent colour and process the token, while the other six stay idle. The two outputs are combined with weights 0.7 and 0.3 into one result that goes to the next layer.](/writing/moe-router.svg "Every expert is scored, only the winners do any work. The next token may pick a completely different pair.")

## The experts aren't experts

The name does a lot of damage here. It suggests a law expert, a Python expert and one who's really into birds.

The Mixtral team checked. They ran different kinds of text through the model and looked at which experts got picked. In their words, they did "not observe obvious patterns in the assignment of experts based on the topic". Routing tracked *syntax* more than subject.

So an expert might handle something like indentation or a certain kind of word, in a way that's hard to put on a business card. Nobody assigned these roles. The router and experts learned together during training, and "whatever made the loss go down" was the entire job description.

Two practical consequences:

- **You can't delete the experts you don't need.** There isn't a cooking expert to remove from your coding assistant.
- **It isn't a group of models having a discussion.** That's a multi-agent system. MoE routing happens inside one model, per token, at each MoE layer.

One caveat: that analysis covers one model with 8 experts per layer. Models with hundreds may behave differently, and Mistral's cards don't say.

## You still pay rent on all of them

This is the part that catches people out. Only 24B parameters are used per token, so you need a GPU for a 24B model, right?

No. The next token might want different experts, so all 422B need to be loaded and ready. **Memory follows the total. Compute follows the active count.**

Rough arithmetic for the weights alone, before any room for context:

| Model | 8-bit | 4-bit |
|---|---|---|
| Mistral 5 Nano (95.2B) | about 95 GB | about 48 GB |
| Mistral 5 Flash (422.1B) | about 422 GB | about 211 GB |

An H100 has 80 GB. That's why the smaller model can fit on one at 4-bit, and why Mistral's card lists eight of them for Flash.

![Two pairs of bars for Mistral 5 Flash, on a shared scale of parameters. The memory bar covers all 422 billion parameters, in danger colour. The compute bar covers only 24 billion, in accent colour. A note reads: buy memory for the first bar, expect per-token work closer to the second.](/writing/moe-memory-vs-compute.svg "Total parameters decide whether it fits. Active parameters decide how much work each token takes.")

The reward comes at generation time. Producing a token is usually limited by how fast weights can be read from memory, which I covered in [speculative decoding](/writing/speculative-decoding-explained). A dense 422B model reads all of it for every token. The MoE reads a small slice. That's also why these models suit machines with lots of memory and modest bandwidth, such as desktops with unified memory.

## What can go wrong

**Popular experts.** Left alone, a router finds a few favourites early in training and sends them everything. They improve, so they get picked more, and the rest never learn. (Every team has seen this happen to whoever once fixed the printer.) The classic fix is an extra training penalty for uneven load. DeepSeek-V3 mostly avoids that penalty by nudging a small bias per expert up or down as load shifts.

**Traffic jams.** With experts spread over GPUs, a burst of tokens wanting the same one creates a hot spot. Mixtral's authors noticed that neighbouring tokens often pick the same experts, which can make this worse.

**Harder fine-tuning.** Hugging Face's [MoE guide](https://huggingface.co/blog/moe) notes that these models have historically been prone to overfitting when fine-tuned. If you're weighing that up, start with [whether you need fine-tuning at all](/writing/fine-tuning-vs-rag-vs-prompting).

## How to read an MoE model card

### 1. Use the total for "will it fit?"

Multiply total parameters by bytes per parameter: 1 for 8-bit, 0.5 for 4-bit. Then leave headroom, because the context needs memory too, and a million-token window isn't stored in good intentions.

### 2. Use the active count for "will it be quick?"

It's a hint, not a promise. Real speed also depends on batching, the serving software and how experts are spread across GPUs.

### 3. Don't use either for "is it clever?"

A 24B-active MoE isn't equivalent to a dense 24B model, and it isn't equivalent to a dense 422B one. Quality has to be measured, ideally on [your own tasks](/writing/llm-evals-and-llm-as-judge).

### 4. Read the licence

"Open weight" isn't one licence. Mixtral is Apache 2.0. Mistral 5 uses its own modified licence, and companies with over $1 billion in annual revenue, or those selling the model as a service, need a separate agreement. Most of us will cope with the first condition.

### 5. Check your serving stack supports it

New MoE designs often need new code. Confirm that your version of vLLM, SGLang or llama.cpp runs the exact model before anyone signs for hardware.

![A decision strip with three questions and the number that answers each. Will it fit uses total parameters times bytes per parameter. Will it be quick uses active parameters, then a benchmark on your own hardware. Is it good enough uses neither number, only evals on your own tasks, drawn in danger colour.](/writing/moe-model-card.svg "Three questions, three different sources. Most bad GPU purchases come from answering the first with the second number.")

## The takeaway

Mixture of experts breaks an old link in language models. A dense model uses everything it has on every token. An MoE model holds a very large set of parameters and, for each token, a small router picks a few experts to do the work. That's how Mistral 5 Flash can carry 422 billion parameters while using about 24 billion at a time.

The bill splits the same way. You need memory for all of the parameters, because any of them could be needed next, but each token only costs the active slice. And the experts aren't departments with subjects. The best public look inside one found routing that follows syntax more than topic, so you can't trim the ones that sound irrelevant.

When the next enormous model lands, find two numbers before reacting to either. The total tells you what to buy. The active count tells you roughly how hard it'll work. Whether it's any good is still your job to find out.

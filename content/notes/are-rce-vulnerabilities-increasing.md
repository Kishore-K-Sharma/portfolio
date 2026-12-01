---
title: "Are Remote Code Execution Bugs Really Getting More Common?"
description: "php2shell in October, two NGINX HTTP/2 flaws and a JVM bug in November: 2026 feels like the year of remote code execution. The numbers mostly agree. Monthly CVE disclosures doubled between January and August, exploited vulnerabilities in eight months passed all of 2025, and Google found that half of the bugs likely discovered by AI lead to code execution. What the data shows, what it doesn't, and what a backend team should change because of it."
date: "2026-11-28"
tags: ["security", "vulnerabilities", "ai", "backend", "devops"]
category: "engineering"
---

If your security feed has felt like a list of three-letter words followed by "2shell" lately, you're not imagining it.

In October, **php2shell** let unauthenticated attackers run code on PHP servers. In November, Wiz disclosed two critical **NGINX HTTP/2** flaws (CVE-2026-123633 and CVE-2026-123007) and Oracle patched **CVE-2026-114938**, a heap overflow in a HotSpot JVM intrinsic that affects Java 17, 21, 25 and 27. Along the way the year also brought unauthenticated code execution bugs in Citrix NetScaler, Check Point gateways and on-premises SharePoint.

That's a lot of "unauthenticated" and a lot of "remote". So, is remote code execution (RCE) actually getting more common, or does it just feel that way because every bug now gets a logo?

The honest answer: **yes, mostly, and the reasons are worth understanding.** But a couple of the scary numbers need context.

## What the numbers say

The most useful dataset this year comes from Google's Threat Intelligence Group (GTIG), [summarised by Help Net Security](https://www.helpnetsecurity.com/2026/10/01/google-ai-discovered-vulnerabilities-remote-code-execution/).

**More vulnerabilities are being disclosed. A lot more.** Monthly CVE disclosures went from **5,045 in January 2026 to 10,740 in August**. That's roughly double in eight months. AhnLab's [Q3 2026 report](https://asec.ahnlab.com/en/95741/) points the same way: about 37,000 CVEs disclosed in the third quarter alone, up roughly 79% on the second.

**More of them are being exploited.** GTIG recorded **141 exploited vulnerabilities between January and August 2026**, already more than the **127 in all of 2025**. Per month, that's about 18 against about 11. Zero-days (bugs exploited before a fix exists) went from an average of 8 a month in 2025 to 11 a month in 2026.

**The dangerous ones are growing fastest.** Vulnerabilities GTIG rates as high risk went from **28 in all of 2025 to 75 in the first eight months of 2026**.

![Paired horizontal bars comparing full-year 2025 with January to August 2026, normalised per month. Exploited vulnerabilities rise from about 11 a month to about 18, and zero-days from 8 a month to 11, drawn on a shared scale. Below a divider, high-risk vulnerabilities are shown as period totals on their own scale: 28 across the twelve months of 2025 against 75 in the first eight months of 2026, the second bar in danger colour.](/writing/rce-trend-per-month.svg "Every line went up, but the high-risk count grew fastest, which matters more than the raw CVE total.")

Then the number that connects all of this to RCE:

**Half of the vulnerabilities GTIG identified as likely found by AI lead to remote code execution, compared with 26% of those found other ways.**

## Why AI-found bugs skew towards RCE

That last statistic says something about how bug hunting is changing.

Finding a memory corruption bug in a C codebase like PHP or NGINX used to be slow, specialist work. Turning that bug into reliable code execution was slower still. It's the kind of job where a skilled researcher spends weeks on one crash.

AI tools have compressed both steps. The php2shell researchers said a single person finished in about a week what would previously have taken a team months, using AI models for discovery, exploit development and adapting the exploit to different PHP versions. Wiz says it found both NGINX bugs with its own AI harness. Wiz put the general point in one line: "The flaws were already there; AI helped us find them."

That explains the skew. If the hard part of finding RCE used to be the time and expertise it took, and AI removes a lot of that, then the bugs that benefit most are exactly the hard, high-value ones. Nobody needs a model to find a missing `htmlspecialchars()`.

It also explains the dates on this year's big bugs. The NGINX integer underflow dates back to **NGINX 1.9.5 in 2015**. The PHP code paths go back to around PHP 5.4. These aren't new mistakes. They're old mistakes that finally met a tool patient enough to find them.

![Two horizontal bars on a 0 to 100 percent scale show the share of bugs that lead to remote code execution: 50 percent for bugs likely found by AI, in danger colour, against 26 percent for bugs found other ways. A note says the likely-AI label is an estimate because CVE records have no field for how a bug was found. Below, a three-step flow reads: weeks per crash as slow expert work, then AI compressing both discovery and exploit development, then old deep bugs surfacing, with NGINX from 2015 and PHP 5.4 code paths as examples.](/writing/rce-trend-ai-rce-share.svg "AI did not create these bugs; it removed the weeks of expert effort that used to keep the deepest ones hidden.")

## What the numbers don't say

Before this turns into "the internet is on fire", some care with the data:

- **More disclosures partly means more looking.** Part of the CVE surge is more bugs being found, not more bugs being created. That's arguably good news: those bugs existed either way, and now they're getting fixed.
- **Most vulnerabilities are never exploited.** GTIG found that only **0.23%** of vulnerabilities disclosed this year, about one in 431, were seen exploited in the wild. The volume is real, but the dangerous slice is small. The trick is knowing which slice you're in.
- **AI attribution is an estimate.** GTIG describes bugs as "likely" AI-discovered, because CVE records have no standard field for it. It also notes that cloud providers often fix AI-found bugs in production without filing CVEs at all, so public data probably undercounts.
- **A scary CVSS score isn't the whole story.** Oracle rates the Java bug **8.1, with high attack complexity**. It only applies where the CPU supports a specific instruction set (AVX-512 VBMI) and the JVM uses the accelerated Base64 decoder, and Rapid7's own proof of concept against Elasticsearch succeeded in one of five attempts. Patch it, absolutely. But it's not the same emergency as an unauthenticated bug that works every time.

![A grid of 431 small cells, one per disclosed vulnerability, all in a pale accent tint except a single cell in danger colour with an arrow pointing to it. The label beside it reads seen exploited in the wild, 0.23 percent or about 1 in 431. Above, a note gives monthly disclosures of 5,045 in January 2026 and 10,740 in August 2026. Below, a note reads: know quickly whether that one is in your stack.](/writing/rce-trend-exploited-slice.svg "Doubling the volume of disclosures does not double your risk; the work is spotting the one bug in hundreds that attackers will actually use.")

So the accurate summary is: **disclosures are way up, exploitation is clearly up, and the share of new bugs that lead to code execution is rising, driven at least partly by AI-assisted research.** Attackers have access to the same tools, and GTIG notes they may be using them to weaponise known bugs faster. In one case it tracked, the first attackers exploited a newly disclosed flaw within four days.

## What a backend team should actually change

The useful response isn't panic. It's admitting that the old patching rhythm was designed for a slower world.

### 1. Patch the runtime, not just the app

php2shell, NGINX and the JVM bug have one thing in common: none of them were in application code. They were in the layer underneath, which most teams update rarely and test even less. Keep an inventory of the runtimes and servers you actually run (language versions, web servers, proxies, base images) with the same care as your application dependencies.

### 2. Measure patch time in days

If attackers can move from disclosure to exploitation in days, a monthly patch window is a month of exposure. For internet-facing critical bugs, aim for days. That means having a tested, boring way to rebuild images and roll them out, so patching is a routine deploy and not a project.

### 3. Remember that restarts are part of the patch

An updated package doesn't fix a process that's still running the old code. That was true for php2shell, and it's true for a JVM that hasn't restarted since its last deploy. "Patched" means the new version is answering traffic.

### 4. Turn off what you don't use

Both NGINX bugs require HTTP/2. Wiz's interim advice, if you can't upgrade yet, was to disable it. php2shell's exposure shrank with session upload progress turned off. Every feature that's on by default but unused is a bit of attack surface you're keeping for no reason. Before the next big bug, go through your web server and runtime config and switch off what nobody needs.

### 5. Watch the boundaries, not just the code

RCE bugs in runtimes run before your logging, your auth and your input validation. Your detection has to live outside the application: a web server process starting a shell, unexpected outbound connections from app servers, workers crashing in bursts. These signals catch the class of bug instead of one specific CVE.

### 6. Use the same tools defensively

If AI makes finding memory corruption cheaper for attackers, it does for you too. Fuzzing and AI-assisted review of your own native code, parsers and request-handling paths are now within reach of teams that could never afford a dedicated security researcher.

## The takeaway

Yes, remote code execution is getting more common, and not just in the headlines. Google's data shows monthly CVE disclosures doubling between January and August 2026, exploited vulnerabilities in eight months overtaking all of 2025, and high-risk exploitation more than doubling. Half of the bugs likely found with AI lead to code execution, against about a quarter of the rest. The clearest explanation is that AI made the slow, expert part of finding deep bugs much cheaper, and the deep bugs were sitting in old C code the whole time.

The context matters too. Much of the rise is more bugs being found rather than more being written, almost all disclosed vulnerabilities are never exploited, and a high CVSS score can hide demanding conditions. The job is to separate the small dangerous slice from the noise quickly, which is mostly a question of knowing what you actually run.

So shift the effort to where this year's worst bugs lived: the runtimes, web servers and base images underneath the application. Keep an inventory, patch internet-facing critical bugs in days rather than weeks, restart what you patch, turn off features nobody uses, and watch for behaviour no healthy server shows. The bugs were always there. What changed is how quickly someone finds them, and that has to change how quickly you respond.

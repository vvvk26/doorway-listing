# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Astro, static output (user chose "a framework"; Astro is Claude's recommendation because it emits plain HTML for GitHub Pages and lets the test control what is in the HTML versus added by script). Node v22.24.0 at `~/.local/node/bin` (not on the shell PATH; call it by full path).

## Users
Two audiences, confirmed by the user on 11 Dec 2026:
- **Home buyers in Melbourne** reading a sale listing, often via an AI assistant, who need the price guide, auction date, inspection times, size and buying conditions.
- **Real-estate agents** who will be shown the before/after as a pitch: "I can optimise your listings so AI answers about them are right."

## Product Purpose
A fictional agency, **Doorway** (working name), with one fictional listing shown two ways: a "typical" listing and an "optimised" one. Same property, same facts, same visual identity; only how the facts are presented differs. Success: AI assistants answer buyer questions correctly far more often about the optimised listing, and humans still find it a listing they'd want to inspect.

## Positioning
The optimised listing is built from an evidence base: a 732-answer audit of how ChatGPT, Gemini and Google AI Mode answer questions about real Melbourne retail pages, which found that ambiguity, not access, predicts wrong answers. No other agency site template is designed and tested against that evidence.

## Operating Context
Buyers ask questions like "What's the price guide?", "When's the auction?", "What's the floor area?", "Can I offer before auction?". Agents judge the pitch by whether it still looks like a premium listing that sells.

## Capabilities and Constraints
- All listing facts are fixed in `../15 Fictional Page Design Brief.md`; both versions must state exactly those facts.
- The typical version may use client-side script only where real agency sites commonly do (inspection booking widget, collapsed terms, injected structured data, price only in a PDF-style document).
- The optimised version must have every fact in the server HTML.
- Everything is fictional; names and address to be checked against real businesses before publishing.
- No claims about Victorian property law in copy beyond naming a "Statement of Information" document.

## Brand Commitments
User wants a **distinct brand identity** for Doorway. Current look (11 Dec, user's request): cinematic, in the spirit of stillform.homes (not copying its name, copy or imagery), with a code-built 3D model of the townhouse. Both versions share it.

## Evidence on Hand
Audit data and findings: `../14 Analysis and Ranking.md`, `../06 Audit Rubric v2.md`, `../Process Journal.md` (P1–P42). No real property photos, testimonials or sales results exist; any imagery must be authored or generated and must not depict a real identifiable property. No invented reviews or sales claims.

## Product Principles
1. One clear answer per buyer question, in the page text.
2. Same facts, same look across both versions: only presentation differs.
3. The optimised page must still sell.
4. Nothing real is imitated.

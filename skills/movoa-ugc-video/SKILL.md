---
name: movoa-ugc-video
description: Plan multi-take UGC ad storyboards with native audio and trigger Movoa AI video generation over MCP or HTTP API.
---

# Movoa UGC & Multi-Take Video Skill

Unlimited AI video generator with sound: on paid plans the tenth take of a shot costs what the first did, and your first clip is free to make right now.

## When to use this skill

- Drafting vertical `9:16` or widescreen `16:9` UGC product hooks, demos, and talking-character scenes with synchronized audio.
- Choosing between MiniMax H3, Grok Imagine Video 1.5, Veo 3.1 Fast, and Seedance 2.5 based on clip length and iteration count.
- Connecting Claude Code, Cursor, Codex, or Gemini CLI to the hosted Movoa Streamable HTTP MCP endpoint (`https://movoa.ai/api/mcp`) or running the local stdio MCP server (`movoa-ugc-ad-mcp`).

## Quick workflow

1. Call `plan_ugc_storyboard` with `product`, `audience`, `hookAngle`, and `targetSeconds` (8–30s).
2. Call `select_movoa_video_model` to pick the best model for multi-take iteration vs single-take continuous footage.
3. Run `generate_movoa_video` with `MOVOA_API_KEY` or open https://movoa.ai/video/ai-ugc-video-generator to test directly in the browser.

## References

- Product home: [Movoa](https://movoa.ai/)
- UGC video tool: https://movoa.ai/video/ai-ugc-video-generator
- Pricing & unlimited plans: https://movoa.ai/pricing
- Hosted MCP setup: https://movoa.ai/mcp
- Machine-readable docs: https://movoa.ai/llms.txt

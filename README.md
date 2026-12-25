# movoa-ugc-ad-mcp

Unlimited AI video generator with sound: on paid plans the tenth take of a shot costs what the first did, and your first clip is free to make right now. `movoa-ugc-ad-mcp` is a zero-dependency Node.js MCP server, Agent Skill (`SKILL.md`), Claude Code plugin, and Gemini CLI extension built for [Movoa](https://movoa.ai/) multi-take UGC, script-to-video, and native-audio workflows.

## What this server does

| Tool | Auth required | Purpose |
| --- | --- | --- |
| `plan_ugc_storyboard` | No (offline) | Builds a 3-shot UGC ad or creator storyboard with camera framing and synchronized audio cues |
| `select_movoa_video_model` | No (offline) | Matches clip length and re-roll cadence to MiniMax H3, Grok Imagine Video 1.5, Veo 3.1 Fast, or Seedance 2.5 |
| `discover_movoa_mcp_tools` | No | Calls Movoa's live Streamable HTTP MCP endpoint (`https://movoa.ai/api/mcp`) for current tool schemas |
| `generate_movoa_video` | `MOVOA_API_KEY` | Submits text-to-video or image-to-video jobs with native audio to `https://movoa.ai/api/ai/generate` |
| `check_movoa_task` | `MOVOA_API_KEY` | Polls task status and retrieves the finished MP4 URL |

## Quick start

```bash
git clone https://github.com/abirhasan7636/movoa-ugc-ad-mcp.git
cd movoa-ugc-ad-mcp
npm test
```

### MCP client config (Claude Desktop / Cursor / Codex)

```json
{
  "mcpServers": {
    "movoa-ugc-ad": {
      "command": "node",
      "args": ["/path/to/movoa-ugc-ad-mcp/src/index.mjs"],
      "env": {
        "MOVOA_API_KEY": "sk-your-key"
      }
    }
  }
}
```

### Remote hosted MCP (zero local install)

Connect directly to Movoa's hosted Streamable HTTP endpoint:

- Endpoint: `https://movoa.ai/api/mcp`
- Setup guide: https://movoa.ai/mcp

### Gemini CLI Extension & Claude Code Plugin

```bash
gemini extensions install https://github.com/abirhasan7636/movoa-ugc-ad-mcp
claude plugin marketplace add abirhasan7636/movoa-ugc-ad-mcp
```

## Movoa video workspaces & documentation

- Main studio: [Movoa](https://movoa.ai/)
- UGC video generator: https://movoa.ai/video/ai-ugc-video-generator
- Pricing & unlimited plans: https://movoa.ai/pricing
- Script to video workspace: https://movoa.ai/video/script-to-video-ai
- Text to video workspace: https://movoa.ai/video/text-to-video
- Native audio video workspace: https://movoa.ai/video/ai-video-with-audio
- Machine-readable site guide: https://movoa.ai/llms.txt

## License

MIT

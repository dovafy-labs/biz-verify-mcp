# biz-verify-mcp

[![EU VIES Live Status](https://verify.dovafy.com/badge/vies.svg)](https://verify.dovafy.com/status)
[![npm version](https://img.shields.io/npm/v/biz-verify-mcp.svg)](https://www.npmjs.com/package/biz-verify-mcp)
[![dovafy-labs/biz-verify-mcp MCP server](https://glama.ai/mcp/servers/dovafy-labs/biz-verify-mcp/badges/score.svg)](https://glama.ai/mcp/servers/dovafy-labs/biz-verify-mcp)
[![Glama MCP Connector](https://img.shields.io/badge/Glama-Remote%20Connector-0F4C5C)](https://glama.ai/mcp/connectors/com.dovafy.verify/biz-verify)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-com.dovafy.verify%2Fbiz--verify-166534)](https://registry.modelcontextprotocol.io/v0.1/servers?search=com.dovafy.verify/biz-verify)

Official lightweight stdio **Model Context Protocol (MCP)** client for **[BizVerify](https://verify.dovafy.com)** by **Dovafy Labs**.

Deterministic, zero-LLM B2B corporate compliance (KYB) tools for AI agents: 32-country offline VAT checksums + resilient EU VIES validation (per-member-state circuit breakers & 7-day Cloudflare KV SWR fallback + official `requestIdentifier` proof IDs), global GLEIF LEI parent-chain resolution, US SEC EDGAR issuers, sub-5ms multi-jurisdiction sanctions screening (**US OFAC SDN, UK FCDO, and UN SC**), 108-country ISO 13616 IBAN Mod-97 & offshore wire-country mismatch detection, and RDAP domain age.

Listed on the [Glama MCP Servers Directory](https://glama.ai/mcp/servers) ([BizVerify Connector](https://glama.ai/mcp/connectors/com.dovafy.verify/biz-verify)) and the Official MCP Registry (`com.dovafy.verify/biz-verify`).

---

## Available Tools (6)

| Tool | Description |
| :--- | :--- |
| `bizverify_sample` | Free cached public-registry KYB compliance examples (no API key required). |
| `bizverify_vat_validate` | 32-country offline VAT checksum + resilient EU VIES REST lookup (optional `requesterVatNumber` for official VIES `requestIdentifier`). |
| `bizverify_iban_validate` | 108-country ISO 13616 IBAN Mod-97-10, SEPA 2025/2026 & high-risk jurisdiction check. |
| `bizverify_entity_lookup` | Global GLEIF LEI (with direct/ultimate parent chains) + US SEC EDGAR issuers. |
| `bizverify_sanctions_screen` | Multi-jurisdiction fuzzy sanctions screening (**US OFAC SDN, UK FCDO, UN SC**, 0-100 dual score). |
| `bizverify_kyb_verify` | All-in-one KYB dossier (`APPROVE` / `MANUAL_REVIEW` / `REJECT`, `riskScore`, `auditId`, invoice `nameMatch`, GLEIF parent screening & wire-country guard). |

---

## Quick Start (Claude Desktop / Cursor / Windsurf)

Get a free **100 calls/month** key on [RapidAPI](https://verify.dovafy.com/go/rapidapi?src=gh-mcp) (no credit card required for `bizverify_sample`):

```json
{
  "mcpServers": {
    "bizverify": {
      "command": "npx",
      "args": ["-y", "biz-verify-mcp"],
      "env": {
        "BIZVERIFY_RAPIDAPI_KEY": "your-rapidapi-key"
      }
    }
  }
}
```

## Remote Streamable HTTP MCP

Connect directly to `https://verify.dovafy.com/mcp` using JSON-RPC 2.0 `POST` requests (MCP `2025-06-18`).
For pay-per-call Base mainnet USDC without signup via HTTP x402 (`$0.002-$0.01/call`), inspect `https://verify.dovafy.com/.well-known/x402`.

## Environment Variables

- `BIZVERIFY_RAPIDAPI_KEY` (or `RAPIDAPI_KEY`): RapidAPI key for live tools.
- `BIZVERIFY_BASE_URL`: Override API base URL (default `https://verify.dovafy.com`).

## Useful Links

- Live 28-Node EU VIES Status Monitor: https://verify.dovafy.com/status
- Free Zero-JS Offline VAT / IBAN / LEI Pre-check: https://verify.dovafy.com/check
- 32 Country VAT Format & Checksum Guides: https://verify.dovafy.com/guides/eu-vat-formats
- API Reference & OpenAPI 3.0.3: https://verify.dovafy.com/docs | https://verify.dovafy.com/openapi.json
- Glama Directory Listing: https://glama.ai/mcp/connectors/com.dovafy.verify/biz-verify
- Support: `support@dovafy.com`

## License

MIT — Copyright (c) 2026 Dovafy Labs. This repository contains only the open-source stdio MCP thin-shell client; the hosted BizVerify verification API operates at `https://verify.dovafy.com`.

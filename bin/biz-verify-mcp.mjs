#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { callBizVerifyApi, validateToolArguments } from '../src/client.mjs';

const INSTRUCTIONS =
  'Deterministic corporate compliance (KYB), EU VIES VAT (32 countries), GLEIF LEI, US SEC EDGAR, multi-jurisdiction sanctions screening (US OFAC SDN, UK FCDO, and UN SC), and 108-country IBAN Mod-97 tools. ' +
  'Start with bizverify_sample (free, no credentials required). ' +
  'Set BIZVERIFY_RAPIDAPI_KEY (or RAPIDAPI_KEY) for live queries.';

const ann = (title, openWorldHint) => ({
  title,
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint,
});

const TOOLS = [
  {
    name: 'bizverify_sample',
    title: 'Free KYB Compliance Sample',
    description:
      'Return static cached public-registry KYB compliance examples (Google Ireland, Apple Inc., and an offshore IBAN mismatch demo) with zero credentials. Do NOT use for live counterparty checks; use bizverify_kyb_verify instead.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: ann('Free KYB Compliance Sample', false),
  },
  {
    name: 'bizverify_vat_validate',
    title: 'Validate EU VIES & International VAT ID',
    description:
      'Validate a VAT/tax ID across 32 countries (27 EU + XI + GB/CH/NO/AU) with offline checksum and resilient EU VIES fallback. Supply requesterVatNumber to receive an official VIES consultation proof requestIdentifier. Use bizverify_kyb_verify if you also need LEI, sanctions, or IBAN checks.',
    inputSchema: {
      type: 'object',
      required: ['vatNumber'],
      properties: {
        vatNumber: {
          type: 'string',
          minLength: 4,
          maxLength: 40,
          description: 'VAT or tax ID prefixed with its 2-letter country code (e.g. IE6388047V, DE129273398).',
        },
        requesterVatNumber: {
          type: 'string',
          minLength: 4,
          maxLength: 40,
          description: 'Optional caller EU/XI VAT number to receive an official VIES requestIdentifier proof ID.',
        },
      },
      additionalProperties: false,
    },
    annotations: ann('Validate EU VIES & International VAT ID', true),
  },
  {
    name: 'bizverify_iban_validate',
    title: 'Validate IBAN (ISO 13616 Mod-97)',
    description:
      'Validate an IBAN across 108 countries using ISO 13616 structure, Mod-97-10 checksum, SEPA status, and high-risk jurisdiction flags. Use bizverify_kyb_verify to cross-check IBAN country against vendor domicile.',
    inputSchema: {
      type: 'object',
      required: ['iban'],
      properties: {
        iban: {
          type: 'string',
          minLength: 15,
          maxLength: 50,
          description: 'IBAN string across 108 ISO 13616 countries (spaces/hyphens allowed).',
        },
      },
      additionalProperties: false,
    },
    annotations: ann('Validate IBAN (ISO 13616 Mod-97)', false),
  },
  {
    name: 'bizverify_entity_lookup',
    title: 'Lookup Legal Entity (GLEIF LEI + SEC EDGAR)',
    description:
      'Lookup a global legal entity via GLEIF LEI (with direct/ultimate parents) and US SEC EDGAR issuers. Provide at least one of query or lei.',
    inputSchema: {
      type: 'object',
      anyOf: [{ required: ['query'] }, { required: ['lei'] }],
      properties: {
        query: {
          type: 'string',
          minLength: 2,
          maxLength: 200,
          description: 'Company legal name, US stock ticker, or SEC CIK (required unless lei is provided).',
        },
        lei: {
          type: 'string',
          minLength: 20,
          maxLength: 24,
          description: 'Exact 20-character ISO 17442 LEI code (required unless query is provided).',
        },
        country: {
          type: 'string',
          minLength: 2,
          maxLength: 2,
          description: 'Optional ISO-2 domicile filter (e.g. US, IE, DE).',
        },
        includeSecProfile: {
          type: 'boolean',
          default: false,
          description: 'When true, fetches live SEC EDGAR CIK filing metadata on exact SEC match.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 10,
          default: 5,
          description: 'Maximum matches to return (1-10, default 5).',
        },
      },
      additionalProperties: false,
    },
    annotations: ann('Lookup Legal Entity (GLEIF LEI + SEC EDGAR)', true),
  },
  {
    name: 'bizverify_sanctions_screen',
    title: 'Screen Global Sanctions Lists (US OFAC, UK FCDO, UN SC)',
    description:
      'Screen an entity, individual, vessel, or aircraft name against merged US Treasury OFAC SDN, UK FCDO Unified Sanctions, and UN Security Council Consolidated lists (listsCovered: ["US_OFAC_SDN", "UK_FCDO", "UN_SC"]) with fuzzy scoring (0-100). EU FSF is not yet included.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          minLength: 2,
          maxLength: 200,
          description: 'Entity, individual, vessel, or aircraft name to screen.',
        },
        type: {
          type: 'string',
          enum: ['entity', 'individual', 'vessel', 'aircraft', 'all'],
          default: 'all',
          description: 'Optional sanctions record type filter (default: all).',
        },
        country: {
          type: 'string',
          maxLength: 64,
          description: 'Optional ISO-2 country code or country name filter.',
        },
        threshold: {
          type: 'integer',
          minimum: 50,
          maximum: 99,
          default: 82,
          description: 'Minimum fuzzy match score (50-99, default 82; >=97 is EXACT_MATCH).',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 25,
          default: 10,
          description: 'Maximum sanctions matches returned (1-25, default 10).',
        },
      },
      additionalProperties: false,
    },
    annotations: ann('Screen Global Sanctions Lists (US OFAC, UK FCDO, UN SC)', false),
  },
  {
    name: 'bizverify_kyb_verify',
    title: 'All-in-One Vendor & Counterparty KYB Dossier',
    description:
      'Run parallel EU VIES VAT, GLEIF LEI + SEC, multi-list sanctions (US OFAC SDN, UK FCDO, UN SC including resolved names & GLEIF parents), 108-country IBAN wire-country consistency, and RDAP domain age checks with APPROVE | MANUAL_REVIEW | REJECT verdict.',
    inputSchema: {
      type: 'object',
      required: ['companyName'],
      properties: {
        companyName: {
          type: 'string',
          minLength: 2,
          maxLength: 200,
          description: 'Declared legal or invoice counterparty name.',
        },
        vatNumber: {
          type: 'string',
          maxLength: 40,
          description: 'Optional VAT/tax ID prefixed with 2-letter country code.',
        },
        requesterVatNumber: {
          type: 'string',
          maxLength: 40,
          description: 'Optional caller EU/XI VAT number for official VIES consultation proof requestIdentifier.',
        },
        lei: {
          type: 'string',
          maxLength: 24,
          description: 'Optional 20-character ISO 17442 LEI code.',
        },
        domain: {
          type: 'string',
          maxLength: 253,
          description: 'Optional corporate website domain for RDAP age verification.',
        },
        iban: {
          type: 'string',
          maxLength: 50,
          description: 'Optional beneficiary bank IBAN for Mod-97 and wire-country mismatch detection.',
        },
        country: {
          type: 'string',
          minLength: 2,
          maxLength: 2,
          description: 'Optional ISO-2 domicile country code.',
        },
      },
      additionalProperties: false,
    },
    annotations: ann('All-in-One Vendor & Counterparty KYB Dossier', true),
  },
];

const server = new Server(
  { name: 'biz-verify-mcp', version: '1.0.0' },
  { capabilities: { tools: {} }, instructions: INSTRUCTIONS },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  if (!TOOLS.some((t) => t.name === name)) {
    return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'UNKNOWN_TOOL', message: `Unknown tool '${name}'.` }) }] };
  }
  const check = validateToolArguments(name, args);
  if (!check.ok) {
    return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'INVALID_PARAMETERS', details: check.details }, null, 2) }] };
  }
  const result = await callBizVerifyApi(name, args);
  const payload = result.ok ? result.data : result;
  return {
    isError: !result.ok,
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    ...(result.ok && payload && typeof payload === 'object' ? { structuredContent: payload } : {}),
  };
});

await server.connect(new StdioServerTransport());

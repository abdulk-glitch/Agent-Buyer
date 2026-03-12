require("dotenv").config();
const express = require("express");
const cors = require("cors");
const Anthropic = require("@anthropic-ai/sdk");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Anthropic Client ────────────────────────────────────────
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// ── Health Check ────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    service: "Procurement Research Agent",
    version: "1.0.0",
    status: "running",
    endpoints: {
      vendor_search: "POST /api/vendor-search",
      health: "GET /health",
    },
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── Main Vendor Search Endpoint ─────────────────────────────
app.post("/api/vendor-search", async (req, res) => {
  const {
    product_name,
    category,
    quantity,
    budget_aed,
    specifications,
    requirements,
  } = req.body;

  // Validate required field
  if (!product_name) {
    return res.status(400).json({
      status: "error",
      message: "product_name is required",
    });
  }

  const requestId = `req_${Date.now()}`;
  const startTime = Date.now();

  console.log(`[${requestId}] Searching vendors for: ${product_name}`);

  try {
    // ── Build Agent Prompt ──────────────────────────────────
    const prompt = buildPrompt({
      product_name,
      category,
      quantity,
      budget_aed,
      specifications,
      requirements,
    });

    // ── Call Claude with Web Search ─────────────────────────
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: prompt }],
    });

    // ── Extract Text Response ───────────────────────────────
    const textBlock = response.content.find((b) => b.type === "text");
    const rawText = textBlock ? textBlock.text : "";

    // ── Parse Vendors from JSON ─────────────────────────────
    const vendors = parseVendors(rawText);

    const duration = Date.now() - startTime;
    console.log(`[${requestId}] Done in ${duration}ms — ${vendors.length} vendors found`);

    // ── Build Response ──────────────────────────────────────
    const result = {
      status: "success",
      request_id: requestId,
      timestamp: new Date().toISOString(),
      duration_ms: duration,
      product: product_name,
      region: "UAE",
      vendor_count: vendors.length,
      vendors: vendors,
      // Kissflow-ready flat fields for direct form mapping
      kissflow: buildKissflowPayload(vendors, requestId),
    };

    return res.status(200).json(result);

  } catch (err) {
    console.error(`[${requestId}] Error:`, err.message);
    return res.status(500).json({
      status: "error",
      request_id: requestId,
      message: err.message,
    });
  }
});

// ── Helper: Build Agent Prompt ──────────────────────────────
function buildPrompt({ product_name, category, quantity, budget_aed, specifications, requirements }) {
  return `You are a UAE procurement research agent. Find the top 3 vendors for this product from UAE e-commerce websites.

PRODUCT REQUEST:
- Product: ${product_name}
- Category: ${category || "General"}
- Quantity: ${quantity || "Not specified"}
- Budget: ${budget_aed ? `AED ${budget_aed}` : "Not specified"}
- Specifications: ${specifications || "Standard"}
- Requirements: ${requirements || "None"}
- Region: UAE

INSTRUCTIONS:
Search UAE e-commerce platforms (noon.com, amazon.ae, carrefouruae.com, tradeling.com, sharafdg.com, jackysonline.com, dubizzle.com, or other relevant UAE B2B/B2C e-commerce sites) for this exact product.

Return ONLY a valid JSON array — no preamble, no markdown, no explanation:

[
  {
    "rank": 1,
    "vendor_name": "Seller or store name",
    "platform": "Website (e.g. noon.com)",
    "url": "Direct product URL",
    "estimated_price_aed": "Price or range in AED",
    "availability": "In Stock / Limited / Out of Stock / Check Website",
    "lead_time": "Delivery estimate (e.g. 1-3 days)",
    "reason": "One sentence why this is a good match"
  },
  { "rank": 2, ... },
  { "rank": 3, ... }
]`;
}

// ── Helper: Parse Vendors JSON ──────────────────────────────
function parseVendors(text) {
  try {
    const match = text.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
  } catch (_) {}
  return [];
}

// ── Helper: Kissflow-ready flat payload ─────────────────────
function buildKissflowPayload(vendors, requestId) {
  const payload = {
    research_status: "Completed",
    request_id: requestId,
    sourced_by: "Procurement Agent v1.0",
    sourced_at: new Date().toISOString(),
  };

  vendors.forEach((v, i) => {
    const n = i + 1;
    payload[`vendor_${n}_name`]         = v.vendor_name || "";
    payload[`vendor_${n}_platform`]     = v.platform || "";
    payload[`vendor_${n}_url`]          = v.url || "";
    payload[`vendor_${n}_price_aed`]    = v.estimated_price_aed || "";
    payload[`vendor_${n}_availability`] = v.availability || "";
    payload[`vendor_${n}_lead_time`]    = v.lead_time || "";
    payload[`vendor_${n}_reason`]       = v.reason || "";
  });

  return payload;
}

// ── Start Server ────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Procurement Agent running on port ${PORT}`);
});

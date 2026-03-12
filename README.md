# Procurement Research Agent API

A lightweight Express.js API that accepts a product request from Kissflow, searches UAE e-commerce websites using Claude AI, and returns 3 ranked vendor options.

---

## Deploy to Render (Step-by-Step)

### Step 1 — Push to GitHub

1. Create a new GitHub repository (e.g. `procurement-agent`)
2. Push this entire folder to it:

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/procurement-agent.git
git push -u origin main
```

---

### Step 2 — Create a Render Web Service

1. Go to [https://render.com](https://render.com) and sign in
2. Click **New** → **Web Service**
3. Connect your GitHub account and select the `procurement-agent` repo
4. Configure the service:

| Setting | Value |
|---|---|
| **Name** | `procurement-agent` |
| **Region** | Singapore (closest to UAE) |
| **Runtime** | Node |
| **Build Command** | `npm install` |
| **Start Command** | `node src/index.js` |
| **Instance Type** | Free (or Starter for production) |

5. Click **Create Web Service**

---

### Step 3 — Add Environment Variable

In your Render service dashboard:

1. Go to **Environment** tab
2. Add:

| Key | Value |
|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-your-key-here` |

Get your API key from: [https://console.anthropic.com](https://console.anthropic.com)

3. Click **Save Changes** — Render will redeploy automatically

---

### Step 4 — Get Your URL

Once deployed, Render gives you a public URL:

```
https://procurement-agent.onrender.com
```

Your API endpoint is:
```
POST https://procurement-agent.onrender.com/api/vendor-search
```

---

## API Reference

### POST /api/vendor-search

**Request Body (JSON):**

```json
{
  "product_name": "Industrial Air Compressor",
  "category": "Industrial Equipment",
  "quantity": "5 units",
  "budget_aed": "15000",
  "specifications": "220V, 50L tank, oil-free, CE certified",
  "requirements": "Ship to Dubai, warranty required"
}
```

| Field | Type | Required |
|---|---|---|
| `product_name` | string | ✅ Yes |
| `category` | string | No |
| `quantity` | string | No |
| `budget_aed` | string | No |
| `specifications` | string | No |
| `requirements` | string | No |

---

**Response (JSON):**

```json
{
  "status": "success",
  "request_id": "req_1718000000000",
  "timestamp": "2025-06-10T10:00:00.000Z",
  "duration_ms": 4200,
  "product": "Industrial Air Compressor",
  "region": "UAE",
  "vendor_count": 3,
  "vendors": [
    {
      "rank": 1,
      "vendor_name": "Al Futtaim Tools",
      "platform": "noon.com",
      "url": "https://www.noon.com/...",
      "estimated_price_aed": "AED 4,200",
      "availability": "In Stock",
      "lead_time": "1-2 days",
      "reason": "Best price match within budget with same-day Dubai delivery."
    },
    { "rank": 2, "..." : "..." },
    { "rank": 3, "..." : "..." }
  ],
  "kissflow": {
    "research_status": "Completed",
    "request_id": "req_1718000000000",
    "sourced_by": "Procurement Agent v1.0",
    "sourced_at": "2025-06-10T10:00:00.000Z",
    "vendor_1_name": "Al Futtaim Tools",
    "vendor_1_platform": "noon.com",
    "vendor_1_url": "https://www.noon.com/...",
    "vendor_1_price_aed": "AED 4,200",
    "vendor_1_availability": "In Stock",
    "vendor_1_lead_time": "1-2 days",
    "vendor_1_reason": "Best price match within budget with same-day Dubai delivery.",
    "vendor_2_name": "...",
    "vendor_3_name": "..."
  }
}
```

---

## Connecting to Kissflow

In your Kissflow procurement process:

1. Add an **Integration** or **Service Task** step after the PR is submitted
2. Set it to call:
   - **Method:** POST
   - **URL:** `https://procurement-agent.onrender.com/api/vendor-search`
   - **Headers:** `Content-Type: application/json`
3. Map your Kissflow form fields to the request body:

```json
{
  "product_name": "{{Item_Name}}",
  "category": "{{Category}}",
  "quantity": "{{Quantity}}",
  "budget_aed": "{{Budget}}",
  "specifications": "{{Technical_Specs}}",
  "requirements": "{{Additional_Requirements}}"
}
```

4. Map the response `kissflow.*` fields back into your Kissflow form fields
5. The next workflow step (e.g. "Procurement Manager Review") receives all 3 vendor options pre-filled

---

## Local Development

```bash
cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env

npm install
npm run dev
```

Test it:
```bash
curl -X POST http://localhost:3000/api/vendor-search \
  -H "Content-Type: application/json" \
  -d '{
    "product_name": "Office Chair",
    "quantity": "10 units",
    "budget_aed": "5000",
    "specifications": "Ergonomic, adjustable height, lumbar support",
    "requirements": "Deliver to Abu Dhabi"
  }'
```

---

## Health Check

```
GET https://procurement-agent.onrender.com/health
```

Returns `{ "status": "ok" }` — use this in Kissflow to verify the service is up before calling the main endpoint.

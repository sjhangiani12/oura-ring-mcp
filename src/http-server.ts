import { createServer } from "./index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express, { Request, Response } from "express";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

// MCP endpoint - handles both GET and POST
// Smithery passes config via query params (e.g., ?ouraAccessToken=xxx)
app.all("/mcp", async (req: Request, res: Response) => {
  // Support multiple ways of passing the token:
  // 1. Smithery's config query param: ?ouraAccessToken=xxx
  // 2. Legacy query param: ?token=xxx
  // 3. Request body: { config: { token: xxx } } or { config: { ouraAccessToken: xxx } }
  const token =
    (req.query.ouraAccessToken as string) ||
    (req.query.token as string) ||
    (req.body?.config?.ouraAccessToken as string) ||
    (req.body?.config?.token as string);

  if (!token) {
    res.status(400).json({
      error: "Missing token. Provide your Oura access token as ?ouraAccessToken=xxx"
    });
    return;
  }

  try {
    const server = createServer({ ouraAccessToken: token });
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => crypto.randomUUID(),
    });

    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (error) {
    console.error("MCP error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Also support /sse for backwards compatibility
app.all("/sse", async (req: Request, res: Response) => {
  const token =
    (req.query.ouraAccessToken as string) ||
    (req.query.token as string) ||
    (req.body?.config?.ouraAccessToken as string) ||
    (req.body?.config?.token as string);

  if (!token) {
    res.status(400).json({
      error: "Missing token. Provide your Oura access token as ?ouraAccessToken=xxx"
    });
    return;
  }

  try {
    const server = createServer({ ouraAccessToken: token });
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => crypto.randomUUID(),
    });

    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (error) {
    console.error("MCP error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Oura Ring MCP server running on port ${PORT}`);
  console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
});

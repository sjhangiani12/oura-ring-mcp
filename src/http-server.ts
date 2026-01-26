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

// Extract token from various sources
function getToken(req: Request): string | undefined {
  // From query param
  if (req.query.token) return req.query.token as string;
  // From Authorization header (Bearer token)
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) return authHeader.slice(7);
  // From X-API-Key header
  if (req.headers["x-api-key"]) return req.headers["x-api-key"] as string;
  // From body config
  if (req.body?.config?.token) return req.body.config.token;
  return undefined;
}

// MCP endpoint - handles both GET and POST
app.all("/mcp", async (req: Request, res: Response) => {
  const token = getToken(req);

  if (!token) {
    res.status(400).json({
      error: "Missing token. Provide your Oura access token via Authorization header, X-API-Key header, or ?token= query param."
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
  const token = getToken(req);

  if (!token) {
    res.status(400).json({
      error: "Missing token. Provide your Oura access token via Authorization header, X-API-Key header, or ?token= query param."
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

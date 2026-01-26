import { createServer } from "./index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import express, { Request, Response } from "express";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Store active sessions
const sessions = new Map<string, StreamableHTTPServerTransport>();

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

// Well-known MCP discovery endpoint
app.get("/.well-known/mcp.json", (_req: Request, res: Response) => {
  res.json({
    name: "oura-ring-mcp",
    version: "1.0.0",
    description: "Oura Ring health data MCP server",
    transport: {
      type: "streamable-http",
      url: "/mcp"
    }
  });
});

// Extract token from various sources
function getToken(req: Request): string | undefined {
  if (req.query.token) return req.query.token as string;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) return authHeader.slice(7);
  if (req.headers["x-api-key"]) return req.headers["x-api-key"] as string;
  if (req.body?.config?.token) return req.body.config.token;
  return undefined;
}

// MCP handler
async function handleMCP(req: Request, res: Response) {
  const token = getToken(req);

  if (!token) {
    res.status(400).json({
      error: "Missing token. Provide via Authorization: Bearer <token> header or ?token= query param."
    });
    return;
  }

  // Get session ID from header
  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  // If we have a session ID and it exists, use that transport
  if (sessionId && sessions.has(sessionId)) {
    const transport = sessions.get(sessionId)!;
    await transport.handleRequest(req, res);
    return;
  }

  // Check if this is an initialize request (new session)
  const body = req.body;
  if (body && isInitializeRequest(body)) {
    // Create new session
    const newSessionId = crypto.randomUUID();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => newSessionId,
    });

    const server = createServer({ ouraAccessToken: token });
    await server.connect(transport);

    sessions.set(newSessionId, transport);

    // Clean up session on close
    transport.onclose = () => {
      sessions.delete(newSessionId);
    };

    await transport.handleRequest(req, res);
    return;
  }

  // No session and not initialize request
  res.status(400).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Bad Request: No session found. Send initialize request first."
    },
    id: null
  });
}

// MCP endpoints
app.all("/", handleMCP);
app.all("/mcp", handleMCP);
app.all("/sse", handleMCP);

// Handle DELETE for session cleanup
app.delete("/mcp", (req: Request, res: Response) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  if (sessionId && sessions.has(sessionId)) {
    sessions.delete(sessionId);
  }
  res.status(204).end();
});

app.listen(PORT, () => {
  console.log(`Oura Ring MCP server running on port ${PORT}`);
  console.log(`MCP endpoints: /, /mcp, /sse`);
});

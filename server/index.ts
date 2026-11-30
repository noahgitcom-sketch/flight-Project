import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { z } from "zod";

const app = express();
const server = createServer(app);
const webSocketServer = new WebSocketServer({ server, path: "/ws" });
const port = Number(process.env.API_PORT ?? 4000);

app.use(cors());
app.use(express.json({ limit: "32kb" }));

const worldConfig = {
  phase: 1,
  engine: "procedural-world",
  defaults: {
    seed: 240612,
    planetRadius: 5,
    terrainResolution: { widthSegments: 256, heightSegments: 160 },
  },
  features: {
    proceduralTerrain: true,
    citiesAndAirports: true,
    atmosphere: true,
    cloudLayer: true,
    liveWorldEvents: true,
    flightDynamics: false,
    cockpit: false,
    avionics: false,
  },
};

const telemetry = {
  phase: 1,
  status: "world-ready",
  activeWorld: "Earth-like procedural planet",
  seed: 240612,
  connectedClients: 0,
  updatedAt: new Date().toISOString(),
};

const seedSchema = z.object({
  seed: z.number().int().min(0).max(4_294_967_295),
});

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    service: "flight-world-api",
    phase: 1,
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/world/config", (_request, response) => {
  response.json(worldConfig);
});

app.get("/api/telemetry/latest", (_request, response) => {
  response.json({
    ...telemetry,
    connectedClients: webSocketServer.clients.size,
    updatedAt: new Date().toISOString(),
  });
});

app.post("/api/world/seed", (request, response) => {
  const parsed = seedSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      ok: false,
      error: "Invalid seed. Expected an integer between 0 and 4294967295.",
    });
    return;
  }

  telemetry.seed = parsed.data.seed;
  telemetry.updatedAt = new Date().toISOString();

  const event = JSON.stringify({
    type: "world.seed.changed",
    payload: { seed: telemetry.seed },
    timestamp: telemetry.updatedAt,
  });

  for (const client of webSocketServer.clients) {
    if (client.readyState === 1) client.send(event);
  }

  response.json({ ok: true, seed: telemetry.seed });
});

webSocketServer.on("connection", (socket) => {
  socket.send(
    JSON.stringify({
      type: "connection.ready",
      payload: { phase: 1, service: "flight-world-api" },
      timestamp: new Date().toISOString(),
    }),
  );
});

server.listen(port, "0.0.0.0", () => {
  console.log("[world-api] listening on 0.0.0.0:" + port);
});

function shutdown() {
  for (const client of webSocketServer.clients) client.close();
  webSocketServer.close();
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

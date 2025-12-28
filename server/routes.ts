import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Sports
  app.get(api.sports.list.path, async (_req, res) => {
    const data = await storage.getSports();
    res.json(data);
  });

  // Leagues
  app.get(api.leagues.list.path, async (_req, res) => {
    const data = await storage.getLeagues();
    res.json(data);
  });

  // Matches
  app.get(api.matches.list.path, async (req, res) => {
    const isLive = req.query.isLive === 'true';
    const isHighlight = req.query.isHighlight === 'true';
    const league = req.query.league as string;
    const data = await storage.getMatches({ isLive, isHighlight, league });
    res.json(data);
  });

  app.get(api.matches.get.path, async (req, res) => {
    const match = await storage.getMatch(req.params.id);
    if (!match) return res.status(404).json({ message: "Match not found" });
    res.json(match);
  });

  // Bets
  app.post(api.bets.create.path, async (req, res) => {
    try {
      const input = api.bets.create.input.parse(req.body);
      const bet = await storage.createBet(input);
      res.status(201).json(bet);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.bets.list.path, async (_req, res) => {
    const bets = await storage.getBets();
    res.json(bets);
  });

  return httpServer;
}

import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("leads.create", () => {
  it("accepts and returns a structured quote request", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.leads.create({
      requestType: "quote",
      projectType: "Moradia",
      category: "Construção nova",
      location: "Braga",
      size: "180 m2",
      plans: "Em desenvolvimento",
      start: "Dentro de 3 meses",
      budget: "100.000 € – 250.000 €",
      name: "Cliente de teste",
      contact: "910000000",
      summary: "Pedido de teste do contrato tRPC.",
    });

    expect(result.success).toBe(true);
    expect(typeof result.saved).toBe("boolean");
  });
});

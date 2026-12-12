import { describe, expect, it, vi } from "vitest";
import { updateAdminCandidatureStatus } from "./admin";

describe("admin candidature controls", () => {
  it("rejects unsupported statuses before contacting Supabase", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await expect(updateAdminCandidatureStatus("00000000-0000-4000-8000-000000000000", "eliminado"))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

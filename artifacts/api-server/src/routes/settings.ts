import { Router } from "express";
import { db, coalitionSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const PRESET_ROW_ID: Record<string, number> = {
  "1992":     1,
  "nov1991":  2,
  "current":  3,
};

function getRowId(preset: unknown): number {
  if (typeof preset === "string" && PRESET_ROW_ID[preset] !== undefined) {
    return PRESET_ROW_ID[preset];
  }
  return 1;
}

router.get("/settings", async (req, res) => {
  const rowId = getRowId(req.query.preset);
  try {
    const rows = await db.select().from(coalitionSettingsTable).where(eq(coalitionSettingsTable.id, rowId));
    if (rows.length === 0) return res.json({ settings: null });
    return res.json({ settings: rows[0].settings });
  } catch (err) {
    console.error("GET /settings error:", err);
    return res.status(500).json({ error: "Failed to load settings" });
  }
});

router.post("/settings", async (req, res) => {
  const rowId = getRowId(req.query.preset);
  try {
    const { settings } = req.body;
    if (!settings || typeof settings !== "object") {
      return res.status(400).json({ error: "Invalid settings payload" });
    }
    await db
      .insert(coalitionSettingsTable)
      .values({ id: rowId, settings })
      .onConflictDoUpdate({ target: coalitionSettingsTable.id, set: { settings, updatedAt: new Date() } });
    return res.json({ ok: true });
  } catch (err) {
    console.error("POST /settings error:", err);
    return res.status(500).json({ error: "Failed to save settings" });
  }
});

export default router;

/**
 * Set (or clear) a hiring company's frontend brand theme.
 * Run after `pnpm db:push` has added the theme_key column.
 *
 *   pnpm set:company-theme <hiringCompanyId> <themeKey|none>           # dry run
 *   pnpm set:company-theme <hiringCompanyId> <themeKey|none> --apply   # write
 *
 * Theme keys must match a theme registered in the frontend (src/themes/).
 */

import "../lib/env.js";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { hiringCompanies } from "../db/schema.js";

const KNOWN_THEMES = ["alsaedy"];

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const [companyId, rawKey] = args.filter((a) => a !== "--apply");

  if (!companyId || !rawKey) {
    console.error("Usage: pnpm set:company-theme <hiringCompanyId> <themeKey|none> [--apply]");
    process.exit(1);
  }

  const themeKey = rawKey === "none" ? null : rawKey;
  if (themeKey && !KNOWN_THEMES.includes(themeKey)) {
    console.error(`Unknown theme "${themeKey}". Known: ${KNOWN_THEMES.join(", ")}`);
    process.exit(1);
  }

  const [company] = await db
    .select({ id: hiringCompanies.id, companyName: hiringCompanies.companyName, themeKey: hiringCompanies.themeKey })
    .from(hiringCompanies)
    .where(eq(hiringCompanies.id, companyId));

  if (!company) {
    console.error(`No hiring company with id ${companyId}`);
    process.exit(1);
  }

  console.log(`Company: ${company.companyName} (${company.id})`);
  console.log(`theme_key: ${company.themeKey ?? "null"} → ${themeKey ?? "null"}`);

  if (!apply) {
    console.log("\nDry run. Re-run with --apply to write.");
    process.exit(0);
  }

  await db
    .update(hiringCompanies)
    .set({ themeKey, updatedAt: new Date() })
    .where(eq(hiringCompanies.id, companyId));

  console.log("✔ Updated");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

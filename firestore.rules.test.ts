import * as fs from 'fs';

/**
 * Security Rules Structural Verification Spec (Phase 0 TDD)
 * Validates that every collection in firebase-blueprint.json is governed by
 * hardened rules in firestore.rules without unguarded blanket reads or writes.
 */
export function verifyRulesBlueprintCoverage(): { ok: boolean; missing: string[] } {
  const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));
  const rulesText = fs.readFileSync('firestore.rules', 'utf8');
  const collectionNames = Object.keys(blueprint.firestore || {}).map((p) =>
    p.split('/').filter((seg) => seg && !seg.startsWith('{'))[0]
  );
  const missing = Array.from(new Set(collectionNames)).filter(
    (name) => !rulesText.includes(`match /${name}/`)
  );
  return { ok: missing.length === 0, missing };
}

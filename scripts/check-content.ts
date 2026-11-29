// Validates packages/content/data (schema + cross-file rules). Used by CI: `npm run content:check`.
import { BundleSchema, rawContent, validateContent } from '../packages/content/src/index';

const parsed = BundleSchema.safeParse(rawContent);
if (!parsed.success) {
  for (const i of parsed.error.issues) console.error(`ERROR ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
const issues = validateContent(parsed.data);
for (const i of issues) console[i.level === 'error' ? 'error' : 'warn'](`${i.level.toUpperCase()} ${i.message}`);
const errors = issues.filter((i) => i.level === 'error').length;
console.log(`content: ${errors} error(s), ${issues.length - errors} warning(s)`);
process.exit(errors ? 1 : 0);

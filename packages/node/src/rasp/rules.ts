import { detectCommandChain, detectReverseShell, detectShellshock } from './detectCommand';
import {
  detectCloudMetadata,
  detectDangerousScheme,
  detectDeepTraversal,
  detectInternalTarget,
  detectJndi,
  detectNullByte,
  detectScanner,
  detectSensitiveFile,
  detectTemplateExpression,
  detectXxe,
} from './detectMisc';
import {
  detectSqliComment,
  detectSqliSchema,
  detectSqliStacked,
  detectSqliTautology,
  detectSqliTime,
  detectSqliUnion,
} from './detectSqli';
import { detectXssDataUri, detectXssDom, detectXssHandler, detectXssJsUri, detectXssScript } from './detectXss';
import type { Match, RaspCategory, RaspSeverity } from './types';

/** The values match the categories of the server's application security module. */
export const CATEGORIES: readonly RaspCategory[] = [
  'sqli',
  'xss',
  'path_traversal',
  'cmd_injection',
  'ssrf',
  'jndi',
  'template_injection',
  'xxe',
  'scanner',
  'decoy',
];

export interface RaspRule {
  id: string;
  category: RaspCategory;
  severity: RaspSeverity;
  score: number;
}

/**
 * - `input`: path, query, bodies, cookies and the headers of `inspectHeaders`
 * - `anyHeader`: `input` plus every header without credentials
 * - `userAgent`: the User-Agent header only
 */
type RuleScope = 'input' | 'anyHeader' | 'userAgent';

export interface InputRule extends RaspRule {
  scope: RuleScope;
  detect: (text: string) => Match | undefined;
}

function rule(
  id: string,
  category: RaspCategory,
  severity: RaspSeverity,
  score: number,
  detect: InputRule['detect'],
  scope: RuleScope = 'input',
): InputRule {
  return { id, category, severity, score, detect, scope };
}

export const INPUT_RULES: readonly InputRule[] = [
  rule('sqli.union_select', 'sqli', 'high', 80, detectSqliUnion),
  rule('sqli.tautology', 'sqli', 'high', 70, detectSqliTautology),
  rule('sqli.stacked_query', 'sqli', 'high', 85, detectSqliStacked),
  rule('sqli.time_based', 'sqli', 'high', 75, detectSqliTime),
  rule('sqli.schema_probe', 'sqli', 'high', 75, detectSqliSchema),
  rule('sqli.comment_terminator', 'sqli', 'medium', 55, detectSqliComment),
  rule('xss.script_tag', 'xss', 'high', 70, detectXssScript),
  rule('xss.event_handler', 'xss', 'high', 70, detectXssHandler),
  rule('xss.javascript_uri', 'xss', 'medium', 55, detectXssJsUri),
  rule('xss.dom_sink', 'xss', 'medium', 50, detectXssDom),
  rule('xss.data_uri', 'xss', 'medium', 50, detectXssDataUri),
  rule('traversal.sensitive_file', 'path_traversal', 'high', 85, detectSensitiveFile),
  rule('traversal.deep', 'path_traversal', 'medium', 50, detectDeepTraversal),
  rule('traversal.null_byte', 'path_traversal', 'medium', 55, detectNullByte),
  rule('cmdi.shell_chain', 'cmd_injection', 'high', 80, detectCommandChain),
  rule('cmdi.reverse_shell', 'cmd_injection', 'critical', 90, detectReverseShell),
  rule('cmdi.shellshock', 'cmd_injection', 'critical', 90, detectShellshock, 'anyHeader'),
  rule('ssrf.cloud_metadata', 'ssrf', 'high', 80, detectCloudMetadata),
  rule('ssrf.internal_target', 'ssrf', 'medium', 60, detectInternalTarget),
  rule('ssrf.dangerous_scheme', 'ssrf', 'medium', 60, detectDangerousScheme),
  rule('jndi.lookup', 'jndi', 'critical', 95, detectJndi, 'anyHeader'),
  rule('ssti.expression', 'template_injection', 'high', 75, detectTemplateExpression),
  rule('xxe.external_entity', 'xxe', 'high', 80, detectXxe),
  rule('scanner.user_agent', 'scanner', 'low', 20, detectScanner, 'userAgent'),
];

export const SINK_RULES = {
  sql: { id: 'sqli.sink_structure', category: 'sqli', severity: 'critical', score: 95 },
  shell: { id: 'cmdi.sink_shell', category: 'cmd_injection', severity: 'critical', score: 95 },
  binary: { id: 'cmdi.sink_binary', category: 'cmd_injection', severity: 'high', score: 85 },
  argument: { id: 'cmdi.sink_argument', category: 'cmd_injection', severity: 'medium', score: 60 },
  pathEscape: { id: 'traversal.sink_escape', category: 'path_traversal', severity: 'critical', score: 90 },
  pathNull: { id: 'traversal.sink_null_byte', category: 'path_traversal', severity: 'high', score: 80 },
  ssrfInternal: { id: 'ssrf.sink_internal', category: 'ssrf', severity: 'high', score: 85 },
  ssrfMetadata: { id: 'ssrf.sink_metadata', category: 'ssrf', severity: 'critical', score: 95 },
} satisfies Record<string, RaspRule>;

export const DECOY_RULES = {
  path: { id: 'decoy.path', category: 'decoy', severity: 'critical', score: 100 },
  credential: { id: 'decoy.credential', category: 'decoy', severity: 'critical', score: 100 },
} satisfies Record<string, RaspRule>;

/** Lists the detection rules. The decoy rules are not included: they only compare hashes. */
export function getRules(): Array<RaspRule & { sink: boolean }> {
  return [
    ...INPUT_RULES.map(({ id, category, severity, score }) => ({ id, category, severity, score, sink: false })),
    ...Object.values(SINK_RULES).map(sinkRule => ({ ...sinkRule, sink: true })),
  ];
}

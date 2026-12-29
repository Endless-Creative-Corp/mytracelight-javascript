import { RuleTester } from 'eslint';
import { describe, test } from 'vitest';
// @ts-expect-error untyped module
import rule from '../../../src/rules/valid-span-origin';

describe('valid-span-origin', () => {
  test('ruleTester', () => {
    const ruleTester = new RuleTester({
      parserOptions: {
        ecmaVersion: 2020,
      },
    });

    ruleTester.run('valid-span-origin', rule, {
      valid: [
        { code: "({ [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN]: 'auto.queue.kafkajs.producer' });" },
        { code: "({ [MYTRACELIGHT_ORIGIN]: 'auto.http.node' });" },
        { code: "({ 'mytracelight.origin': 'manual' });" },
        { code: "span.setAttribute(SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN, 'auto.db.pg');" },
        { code: '({ [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN]: origin });' },
        { code: "({ origin: 'not.checked' });" },
        { code: "span.setAttribute('other', 'a-b');" },
        { code: "const ORIGIN = 'auto.cache.cloudflare.kv';" },
        { code: "const OPENAI_ORIGIN = 'auto.ai.openai';" },
        { code: "const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN = 'mytracelight.origin';" },
        { code: "const ORIGINAL_ENTRY_QUERY = '?mytracelight-cloudflare-original';" },
        { code: 'const ORIGIN = `auto.${op}.angular`;' },
      ],
      invalid: [
        {
          code: "({ [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN]: 'auto.http.node.server.extra' });",
          errors: [{ messageId: 'badFormat' }],
        },
        {
          code: "({ [MYTRACELIGHT_ORIGIN]: 'auto.http.my-lib' });",
          errors: [{ messageId: 'badFormat' }],
        },
        {
          code: "({ 'mytracelight.origin': 'node.http' });",
          errors: [{ messageId: 'badFormat' }],
        },
        {
          code: "span.setAttribute('mytracelight.origin', 'auto.http..node');",
          errors: [{ messageId: 'badFormat' }],
        },
        {
          code: "const ORIGIN = 'auto.cache.my-lib';",
          errors: [{ messageId: 'badFormat' }],
        },
        {
          code: "const MONGO_ORIGIN = 'auto.db.otel.mongo';",
          errors: [{ messageId: 'toolingPart', data: { origin: 'auto.db.otel.mongo', part: 'otel' } }],
        },
        {
          code: "({ [SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN]: 'auto.db.otel.mongo' });",
          errors: [{ messageId: 'toolingPart', data: { origin: 'auto.db.otel.mongo', part: 'otel' } }],
        },
      ],
    });
  });
});

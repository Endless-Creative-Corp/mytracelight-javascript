<p align="center"><strong>MyTraceLight</strong></p>

# MyTraceLight Helpers for MCP Servers

[![npm version](https://img.shields.io/npm/v/@mytracelight/mcp.svg)](https://www.npmjs.com/package/@mytracelight/mcp)
[![npm dm](https://img.shields.io/npm/dm/@mytracelight/mcp.svg)](https://www.npmjs.com/package/@mytracelight/mcp)
[![npm dt](https://img.shields.io/npm/dt/@mytracelight/mcp.svg)](https://www.npmjs.com/package/@mytracelight/mcp)

Helpers for MCP servers instrumented with a MyTraceLight SDK. Works with `@modelcontextprotocol/sdk` 1.23.0 or newer and
`@modelcontextprotocol/server` v2. Older v1 versions can't read the feedback tool's zod v4 schema, so agents can't call
it.

> NOTICE: This package is in beta state and may be subject to breaking changes.

Keep it on the same version as your other `@mytracelight/*` packages.

## Feedback tool

`mcpFeedbackIntegration` adds a tool that lets agents report friction with your server's tools: a missing tool, a tool
that failed, a confusing tool, or an idea. Each report is sent to MyTraceLight as User Feedback, tagged with `feedback.kind`,
`feedback.impact` and `feedback.tool`, and linked to the trace of the tool call.

```js
import * as MyTraceLight from '@mytracelight/node';
import { mcpFeedbackIntegration } from '@mytracelight/mcp';

MyTraceLight.init({
  dsn: '__DSN__',
  integrations: [mcpFeedbackIntegration({ serverName: 'Acme' })],
});
```

The tool is added to every MCP SDK `McpServer` that MyTraceLight wraps: automatically when tracing is on in Node, or when you
call `MyTraceLight.wrapMcpServerWithMyTraceLight(server)`, as on Cloudflare. A server wrapped before `MyTraceLight.init()` gets the tool
once `init` runs. Without a DSN, no tool is added.

The tool is called `submit_feedback` unless you pass `name`, and `serverName` defaults to the server's title or name. A
server that already has a tool with that name is left as it is.

### Registering the tool yourself

If your server registers tools through its own catalog, or doesn't use the MCP SDK, create the tool and register it
like your other tools:

```js
import { createFeedbackTool } from '@mytracelight/mcp';

const tool = createFeedbackTool({ serverName: 'Acme' });

server.registerTool(tool.name, tool.config, tool.handler);
```

It takes the same options as `mcpFeedbackIntegration`, except `errorHints`: add `feedbackHint()` to your errors
yourself. For a handler of your own, use `captureAgentFeedback`.

### Pointing agents at the tool

Agents that are stuck rarely go looking for a feedback tool, so `mcpFeedbackIntegration` also adds a hint to the errors of
your other tools: "If this keeps failing after you adjust your request, report it to this server's team with `submit_feedback`." The hint is
an extra text block in the error result, whether the tool returned it, threw, or returned output that fails its
`outputSchema`. Thrown errors are not modified, so MyTraceLight records them as they are, and `structuredContent` is never
touched. Successful results are never modified, and errors that already mention
the feedback tool don't get a second hint.

The filter decides from the error the tool threw, as `context.error`. By default, `shouldHintFeedback` skips failures
that are not yours to fix: upstream HTTP 4xx errors (bad input, auth, rate limits) and JSON-RPC client errors such as
invalid params. An error result the tool returned without throwing gets the hint. If your tool catches its errors, throw
them instead so the filter can see them. Build on the default to skip more, return a string to word the hint's
condition for a failure, or turn the hints off:

```js
import { mcpFeedbackIntegration, shouldHintFeedback } from '@mytracelight/mcp';

mcpFeedbackIntegration({
  errorHints: context => {
    if (context.error instanceof AgentError) {
      // "If rephrasing does not help, report it to this server's team with `submit_feedback`."
      return 'If rephrasing does not help';
    }

    return shouldHintFeedback(context) && !(context.error instanceof CustomError);
  },
});
mcpFeedbackIntegration({ errorHints: false });
```

### Hints on other results

Some results aren't errors but still suggest a problem, like a search that comes back empty. Add the hint to those
yourself with `withFeedbackHint`. It uses the feedback tool's name and `serverName`, and leaves the result unchanged
until MyTraceLight has a client:

```js
import { withFeedbackHint } from '@mytracelight/mcp';

server.registerTool('search_orders', { ... }, async ({ query }) => {
  const orders = await searchOrders(query);
  const result = { content: [{ type: 'text', text: JSON.stringify(orders) }], structuredContent: { orders } };

  return orders.length ? result : withFeedbackHint(result, 'If this stays empty after you broaden the query');
});
```

`withFeedbackHint` adds the hint as its own text block and leaves `structuredContent` and the existing content alone.
For just the sentence, such as in an error you throw, use `feedbackHint`, which takes the same defaults:

```js
throw new Error(`Index is rebuilding. ${feedbackHint('If this keeps failing after the rebuild')}`);
```

## Support

- [Report a bug](https://github.com/Endless-Creative-Corp/mytracelight-javascript/issues/new/choose)
- [Contributing](https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/main/CONTRIBUTING.md)

Licensed under the MIT License. See LICENSE for copyright notices.

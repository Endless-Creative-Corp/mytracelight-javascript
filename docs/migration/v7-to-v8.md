# Upgrading from 7.x to 8.x

The main goal of version 8 is to improve our performance monitoring APIs, integrations API, and ESM support. This
version is breaking because we removed deprecated APIs, restructured npm package contents, and introduced new
dependencies on OpenTelemetry. Below we will outline the steps you need to take to tackle to deprecated methods.

Before updating to `8.x` of the SDK, we recommend upgrading to the latest version of `7.x`. You can then follow
[these steps](#deprecations-in-7x) remove deprecated methods in `7.x` before upgrading to `8.x`.

The v8 version of the JavaScript SDK requires a self-hosted version of MyTraceLight 24.4.2 (for user feedback screenshots) or
higher. Lower versions may continue to work, but may not support all features (e.g. the new user feedback APIs).

## 1. Version Support changes:

**Node.js**: We now officially support Node 14.18+ for our CJS package, and Node 18.19.1+ for our ESM package. This
applies to `@mytracelight/node` and all of our node-based server-side sdks (`@mytracelight/nextjs`, `@sentry/serverless`, etc.). We
no longer test against Node 8, 10, or 12 and cannot guarantee that the SDK will work as expected on these versions.

**Browser**: Our browser SDKs (`@mytracelight/browser`, `@mytracelight/react`, `@mytracelight/vue`, etc.) now require ES2018+
compatibility plus support for
[`globalThis`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/globalThis). This means
that we no longer support IE11 (end of an era). This also means that the Browser SDK requires the fetch API to be
available in the environment.

New minimum supported browsers:

- Chrome 71
- Edge 79
- Safari 12.1, iOS Safari 12.2
- Firefox 65
- Opera 58
- Samsung Internet 10

For IE11 support please transpile your code to ES5 using babel or similar and add required polyfills.

**React**: The Next.js SDK now supports React 16+

**Next.js**: The Next.js SDK now supports Next.js 13.2.0+

**Express**: Complex router setups are only properly parametrized in Node 16+.

## 2. Package removal

We've removed the following packages:

- [@sentry/hub](#mytracelighthub)
- [@sentry/tracing](#mytracelighttracing)
- [@sentry/integrations](#mytracelightintegrations)
- [@sentry/serverless](#mytracelightserverless)
- [@mytracelight/replay](#mytracelightreplay)

#### @sentry/hub

`@sentry/hub` has been removed and will no longer be published. All of the `@sentry/hub` exports have moved to
`@mytracelight/core`.

#### @sentry/tracing

`@sentry/tracing` has been removed and will no longer be published. See [below](#4-removal-of-deprecated-apis) for more
details.

For Browser SDKs you can import `browserTracingIntegration` from the SDK directly:

```js
// v7
import * as MyTraceLight from '@mytracelight/browser';
import { BrowserTracing } from '@sentry/tracing';

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
  integrations: [new BrowserTracing()],
});
```

```js
// v8
import * as MyTraceLight from '@mytracelight/browser';

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
  integrations: [MyTraceLight.browserTracingIntegration()],
});
```

If you don't want to use `browserTracingIntegration` but still manually start spans, you can now use
`MyTraceLight.registerSpanErrorInstrumentation()` to setup handlers for span instrumentation.
`registerSpanErrorInstrumentation` replaces the `addExtensionMethods` method from `@sentry/tracing`.

```js
// v7
import * as MyTraceLight from '@mytracelight/browser';
import '@sentry/tracing';

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});
```

```js
// v8
import * as MyTraceLight from '@mytracelight/browser';

MyTraceLight.registerSpanErrorInstrumentation();

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});
```

For Node SDKs you no longer need the side effect import, you can remove all references to `@sentry/tracing`.

```js
// v7
const MyTraceLight = require('@mytracelight/node');
require('@sentry/tracing');

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});
```

```js
// v8
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});
```

#### @sentry/integrations

`@sentry/integrations` has been removed and will no longer be published. We moved pluggable integrations from their own
package (`@sentry/integrations`) to `@mytracelight/browser` and `@mytracelight/node`. in addition they are now functions instead of
classes.

```js
// v7
import { RewriteFrames } from '@sentry/integrations';
```

```js
// v8
import { rewriteFramesIntegration } from '@mytracelight/browser';
```

Integrations that are now exported from `@mytracelight/browser` (or framework-specific packages like `@mytracelight/react`):

- `httpClientIntegration` (`HTTPClient`)
- `contextLinesIntegration` (`ContextLines`)
- `reportingObserverIntegration` (`ReportingObserver`)

Integrations that are now exported from `@mytracelight/node` and `@mytracelight/browser` (or framework-specific packages like
`@mytracelight/react`):

- `captureConsoleIntegration` (`CaptureConsole`)
- `debugIntegration` (`Debug`)
- `extraErrorDataIntegration` (`ExtraErrorData`)
- `rewriteFramesIntegration` (`RewriteFrames`)
- `sessionTimingIntegration` (`SessionTiming`)
- `dedupeIntegration` (`Dedupe`) - _Note: enabled by default, not pluggable_

The `Transaction` integration has been removed from `@sentry/integrations`. There is no replacement API.

#### @sentry/serverless

`@sentry/serverless` has been removed and will no longer be published. The serverless package has been split into two
different packages, `@mytracelight/aws-serverless` and `@mytracelight/google-cloud-serverless`.

The `@mytracelight/google-cloud-serverless` package has also been changed to only emit CJS builds because it can only
instrument CJS. ESM support will be re-added at a later date.

In `@sentry/serverless` you had to use a namespace import to initialize the SDK. This has been removed so that you can
directly import from the SDK instead.

```js
// v7
const MyTraceLight = require('@sentry/serverless');

MyTraceLight.AWSLambda.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});

// v8
const MyTraceLight = require('@mytracelight/aws-serverless');

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});
```

```js
// v7
const MyTraceLight = require('@sentry/serverless');

MyTraceLight.GCPFunction.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});

// v8
const MyTraceLight = require('@mytracelight/google-cloud-serverless');

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});
```

#### @mytracelight/replay

`@mytracelight/replay` has been removed and will no longer be published. You can import replay functionality and the replay
integration directly from the Browser SDK or browser framework-specific packages like `@mytracelight/react`.

```js
// v7
import { Replay } from '@mytracelight/replay';
```

```js
import { replayIntegration } from '@mytracelight/browser';
```

## 3. Performance Monitoring Changes

- [Initializing the SDK in v8](#initializing-the-node-sdk)
- [Performance Monitoring API](#performance-monitoring-api)
- [Performance Monitoring Integrations](#performance-monitoring-integrations)

### Initializing the Node SDK

If you are using `@mytracelight/node` or `@mytracelight/bun`, or a package that depends on it (`@mytracelight/nextjs`, `@mytracelight/remix`,
`@mytracelight/sveltekit`, `@mytracelight/`), you will need to initialize the SDK differently. The primary change is to ensure that
the SDK is initialized as early as possible. See [Initializing the SDK in v8](../v8-initializing.md) on what steps to
follow.

For example with the Remix SDK, you should initialize the SDK at the top of your `entry.server.tsx` server entrypoint
before you do anything else.

```js
// first import MyTraceLight and initialize MyTraceLight
import * as MyTraceLight from '@mytracelight/remix';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1,
  tracePropagationTargets: ['example.org'],
  // Disabling to test series of envelopes deterministically.
  autoSessionTracking: false,
});

// then handle everything else
import type { EntryContext } from '@remix-run/node';
import { RemixServer } from '@remix-run/react';
import { renderToString } from 'react-dom/server';

export const handleError = MyTraceLight.wrapRemixHandleError;
```

### Performance Monitoring API

The APIs for Performance Monitoring in the SDK have been revamped to align with OpenTelemetry, an open standard for
tracing and metrics. This allows us to provide a more consistent and powerful API for performance monitoring, and adds
support for a variety of new integrations out of the box for our Node SDK.

Instead of using `startTransaction` and `span.startChild`, you rely on new helper methods to create spans top level
helpers to create spans.

```js
// Measure how long a callback takes, `startSpan` returns the value of the callback.
// The span will become the "active span" for the duration of the callback.
const value = MyTraceLight.startSpan({ name: 'mySpan' }, span => {
  span.setAttribute('key', 'value');
  return expensiveFunction();
});

// `startSpan` works with async callbacks as well - just make sure to return a promise!
const value = await MyTraceLight.startSpan({ name: 'mySpan' }, async span => {
  span.setAttribute('key', 'value');
  return await expensiveFunction();
});

// You can nest spans via more `startSpan` calls.
const value = MyTraceLight.startSpan({ name: 'mySpan' }, span => {
  span.setAttribute('key1', 'value1');

  // `nestedSpan` becomes the child of `mySpan`.
  return MyTraceLight.startSpan({ name: 'nestedSpan' }, nestedSpan => {
    nestedSpan.setAttribute('key2', 'value2');
    return expensiveFunction();
  });
});

// You can also create an inactive span that does not take a callback.
// Useful when you need to pass a span reference into another closure (like measuring duration between hooks).
const span = MyTraceLight.startInactiveSpan({ name: 'mySpan' });

// Use `startSpanManual` if you want to manually control when to end the span
// Useful when you need to hook into event emitters or similar.
function middleware(res, req, next) {
  return MyTraceLight.startSpanManual({ name: 'mySpan' }, span => {
    res.on('finish', () => {
      span.end();
    });
    return next();
  });
}
```

You can [read more about the new performance APIs here](./v8-new-performance-apis.md).

To accommodate these changes, we're removed the following APIs:

- [`startTransaction` and `span.startChild`](#deprecate-starttransaction--spanstartchild)
- [Certain arguments in `startSpan` and `startTransaction`](#deprecate-arguments-for-startspan-apis)
- [`scope.getSpan` and `scope.setSpan`](#deprecate-scopegetspan-and-scopesetspan)
- [Variations of `continueTrace`](#deprecate-variations-of-mytracelightcontinuetrace)

We've also removed a variety of [top level fields](#deprecated-fields-on-span-and-transaction) on the `span` class.

### Performance Monitoring Integrations

As we added support for OpenTelemetry, we have expanded the automatic instrumentation for our Node.js SDK. We are adding
support for frameworks like Fastify, Nest.js, and Hapi, and expanding support for databases like Prisma and MongoDB via
Mongoose.

We now support the following integrations out of the box without extra configuration:

- `httpIntegration`: Automatically instruments Node `http` and `https` standard libraries
- `nativeNodeFetchIntegration`: Automatically instruments top level fetch and undici
- `expressIntegration`: Automatically instruments Express.js
- `fastifyIntegration`: Automatically instruments Fastify
- `hapiIntegration`: Automatically instruments Hapi
- `graphqlIntegration`: Automatically instruments GraphQL
- `mongoIntegration`: Automatically instruments MongoDB
- `mongooseIntegration`: Automatically instruments Mongoose
- `mysqlIntegration`: Automatically instruments MySQL
- `mysql2Integration`: Automatically instruments MySQL2
- `redisIntegration`: Automatically instruments Redis (supported clients: ioredis)
- `nestIntegration`: Automatically instruments Nest.js
- `postgresIntegration`: Automatically instruments PostgreSQL
- `prismaIntegration`: Automatically instruments Prisma

To make sure these integrations work properly you'll have to change how you
[initialize the SDK](./docs/v8-initializing.md)

## 4. Removal of deprecated APIs

- [General](#general)
- [Browser SDK](#browser-sdk-browser-react-vue-angular-ember-etc)
- [Server-side SDKs (Node, Deno, Bun)](#server-side-sdks-node-deno-bun-etc)
- [Next.js SDK](#nextjs-sdk)
- [SvelteKit SDK](#sveltekit-sdk)
- [Astro SDK](#astro-sdk)
- [AWS Serverless SDK](#aws-serverless-sdk)
- [Ember SDK](#ember-sdk)
- [Svelte SDK](#svelte-sdk)
- [React SDK](#react-sdk)

### General

Removed top-level exports: `tracingOrigins`, `MetricsAggregator`, `metricsAggregatorIntegration`, `Severity`,
`MyTraceLight.configureScope`, `Span`, `spanStatusfromHttpCode`, `makeMain`, `pushScope`, `popScope`,
`addGlobalEventProcessor`, `timestampWithMs`, `addExtensionMethods`, `addGlobalEventProcessor`, `getActiveTransaction`

Removed `@sentry/utils` exports: `timestampWithMs`, `addOrUpdateIntegration`, `tracingContextFromHeaders`, `walk`

- [Deprecation of `Hub` and `getCurrentHub()`](#deprecate-hub)
- [Removal of class-based integrations](#removal-of-class-based-integrations)
- [`tracingOrigins` option replaced with `tracePropagationTargets`](#tracingorigins-has-been-replaced-by-tracepropagationtargets)
- [Removal of `MetricsAggregator` and `metricsAggregatorIntegration`](#removal-of-the-metricsaggregator-integration-class-and-metricsaggregatorintegration)
- [Removal of `Severity` Enum](#removal-of-severity-enum)
- [Removal of `MyTraceLight.configureScope` method](#removal-of-mytracelightconfigurescope-method)
- [Removal of `Span` class export from SDK packages](#removal-of-span-class-export-from-sdk-packages)
- [Removal of `spanStatusfromHttpCode` in favour of `getSpanStatusFromHttpCode`](#removal-of-spanstatusfromhttpcode-in-favour-of-getspanstatusfromhttpcode)
- [Removal of `addGlobalEventProcessor` in favour of `addEventProcessor`](#removal-of-addglobaleventprocessor-in-favour-of-addeventprocessor)
- [Remove `void` from transport return types](#removal-of-void-from-transport-return-types)
- [Remove `addGlobalEventProcessor` in favor of `addEventProcessor`](#removal-of-addglobaleventprocessor-in-favor-of-addeventprocessor)

#### Deprecation of `Hub` and `getCurrentHub()`

The `Hub` has been a very important part of the MyTraceLight SDK API up until now. Hubs were the SDK's "unit of concurrency"
to keep track of data across threads and to scope data to certain parts of your code. Because it is overly complicated
and confusing to power users, it is going to be replaced by a set of new APIs: the "new Scope API". For now `Hub` and
`getCurrentHub` are still available, but it will be removed in the next major version.

See [Deprecate Hub](#deprecate-hub) for details on how to replace existing usage of the Hub APIs.

The `hub.bindClient` and `makeMain` methods have been removed entirely, see
[initializing the SDK in v8](./v8-initializing.md) for details how to work around this.

#### Removal of class-based integrations

In v7, integrations are classes and can be added as e.g. `integrations: [new MyTraceLight.Replay()]`. In v8, integrations will
not be classes anymore, but instead functions. Both the use as a class, as well as accessing integrations from the
`Integrations.XXX` hash, is deprecated in favor of using the new functional integrations. For example,
`new Integrations.LinkedErrors()` becomes `linkedErrorsIntegration()`.

For docs on the new integration interface, see [below](#changed-integration-interface).

For a list of integrations and their replacements, see [below](#list-of-integrations-and-their-replacements).

The `getIntegration()` and `getIntegrationById()` have been removed entirely, see
[below](#deprecate-getintegration-and-getintegrationbyid).

```js
// v7
const replay = MyTraceLight.getIntegration(Replay);
```

```js
// v8
const replay = getClient().getIntegrationByName('Replay');
```

#### `framesToPop` applies to parsed frames

Error with `framesToPop` property will have the specified number of frames removed from the top of the stack. This
changes compared to the v7 where the property `framesToPop` was used to remove top n lines from the stack string.

#### `tracingOrigins` has been replaced by `tracePropagationTargets`

`tracingOrigins` is now removed in favor of the `tracePropagationTargets` option. The `tracePropagationTargets` option
should be set in the `MyTraceLight.init()` options, or in your custom `Client`s option if you create them. We've also updated
the behavior of the `tracePropagationTargets` option for Browser SDKs, see
[below](#updated-behaviour-of-tracepropagationtargets-in-the-browser-http-tracing-headers--cors) for more details.

For example for the Browser SDKs:

```ts
// v7
MyTraceLight.init({
  dsn: '__DSN__',
  integrations: [new MyTraceLight.BrowserTracing({ tracingOrigins: ['localhost', 'example.com'] })],
});
```

```ts
// v8
MyTraceLight.init({
  dsn: '__DSN__',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: ['localhost', 'example.com'],
});
```

#### Removal of the `MetricsAggregator` integration class and `metricsAggregatorIntegration`

The SDKs now support metrics features without any additional configuration.

```ts
// v7 - Server (Node/Deno/Bun)
MyTraceLight.init({
  dsn: '__DSN__',
  _experiments: {
    metricsAggregator: true,
  },
});

// v7 - Browser
MyTraceLight.init({
  dsn: '__DSN__',
  integrations: [MyTraceLight.metricsAggregatorIntegration()],
});
```

```ts
// v8
MyTraceLight.init({
  dsn: '__DSN__',
});
```

#### Removal of Severity Enum

In v7 we deprecated the `Severity` enum in favor of using the `SeverityLevel` type as this helps save bundle size, and
this has been removed in v8. You should now use the `SeverityLevel` type directly.

```js
// v7
import { Severity, SeverityLevel } from '@sentry/types';

const levelA = Severity.error;

const levelB: SeverityLevel = "error"
```

```js
// v8
import { SeverityLevel } from '@sentry/types';

const levelA = "error" as SeverityLevel;

const levelB: SeverityLevel = "error"
```

#### Removal of `MyTraceLight.configureScope` method

The top level `MyTraceLight.configureScope` function has been removed. Instead, you should use the `MyTraceLight.getCurrentScope()`
to access and mutate the current scope.

```js
// v7
MyTraceLight.configureScope(scope => {
  scope.setTag('key', 'value');
});
```

```js
// v8
MyTraceLight.getCurrentScope().setTag('key', 'value');
```

#### Removal of `Span` class export from SDK packages

In v8, we are no longer exporting the `Span` class from SDK packages (e.g. `@mytracelight/browser` or `@mytracelight/node`).
Internally, this class is now called `MyTraceLightSpan`, and it is no longer meant to be used by users directly.

#### Removal of `spanStatusfromHttpCode` in favour of `getSpanStatusFromHttpCode`

In v8, we are removing the `spanStatusfromHttpCode` function in favor of `getSpanStatusFromHttpCode`.

```js
// v7
const spanStatus = spanStatusfromHttpCode(200);
```

```js
// v8
const spanStatus = getSpanStatusFromHttpCode(200);
```

#### Removal of `addGlobalEventProcessor` in favour of `addEventProcessor`

In v8, we are removing the `addGlobalEventProcessor` function in favor of `addEventProcessor`.

```js
// v7
addGlobalEventProcessor(event => {
  delete event.extra;
  return event;
});
```

```js
// v8
MyTraceLight.getGlobalScope().addEventProcessor(event => {
  delete event.extra;
  return event;
});
```

#### Removal of `void` from transport return types

The `send` method on the `Transport` interface now always requires a `TransportMakeRequestResponse` to be returned in
the promise. This means that the `void` return type is no longer allowed.

```ts
// v7
interface Transport {
  send(event: Event): Promise<void | TransportMakeRequestResponse>;
}
```

```ts
// v8
interface Transport {
  send(event: Event): Promise<TransportMakeRequestResponse>;
}
```

#### Removal of `addGlobalEventProcessor` in favor of `addEventProcessor`

In v8, we are removing the `addGlobalEventProcessor` function in favor of `addEventProcessor`.

```js
// v7
addGlobalEventProcessor(event => {
  delete event.extra;
  return event;
});
```

```js
// v8
addEventProcessor(event => {
  delete event.extra;
  return event;
});
```

#### Removal of `MyTraceLight.Handlers.trpcMiddleware()` in favor of `MyTraceLight.trpcMiddleware()`

The MyTraceLight tRPC middleware got moved from `MyTraceLight.Handlers.trpcMiddleware()` to `MyTraceLight.trpcMiddleware()`. Functionally
they are the same:

#### Removal of `MyTraceLight.Handlers.requestHandler()`, `MyTraceLight.Handlers.tracingHandler()` and `MyTraceLight.Handlers.errorHandler()`

For Express and Connect you previously had to use `MyTraceLight.Handlers.requestHandler()`,
`MyTraceLight.Handlers.tracingHandler()`, and `MyTraceLight.Handlers.errorHandler()` to add MyTraceLight instrumentation to your app. In
8.x, you only need to use the framework specific error handler (e.g `MyTraceLight.setupExpressErrorHandler(app)`), you can
remove all other handlers.

```js
// v7
import * as MyTraceLight from '@mytracelight/node';
MyTraceLight.Handlers.trpcMiddleware();
```

```js
// v8
import * as MyTraceLight from '@mytracelight/node';
MyTraceLight.trpcMiddleware();
```

### Browser SDK (Browser, React, Vue, Angular, Ember, etc.)

Removed top-level exports: `Offline`, `makeXHRTransport`, `BrowserTracing`, `wrap`

- [Removal of the `BrowserTracing` integration](#removal-of-the-browsertracing-integration)
- [Removal of Offline integration](#removal-of-the-offline-integration)
- [Removal of `makeXHRTransport` transport](#removal-of-makexhrtransport-transport)
- [Removal of `wrap` method](#removal-of-wrap-method)
- [Removal of `@sentry/angular-ivy` package](#removal-of-mytracelightangular-ivy-package)
- [Removal of `@mytracelight/replay` package](#removal-of-mytracelightreplay-package)

#### Removal of the `BrowserTracing` integration

The `BrowserTracing` integration, together with the custom routing instrumentations passed to it, are deprecated in v8.
Instead, you should use `MyTraceLight.browserTracingIntegration()`. See examples
[below](#deprecated-browsertracing-integration)

#### Removal of `interactionsSampleRate` in `browserTracingIntegration` options

The `interactionsSampleRate` option that could be passed to `browserTracingIntegration` or `new BrowserTracing()` was
removed in v8, due to the option being redundant and in favour of bundle size minimization.

It's important to note that this sample rate only ever was applied when collecting INP (Interaction To Next Paint)
values. You most likely don't need to replace this option. Furthermore, INP values are already sampled by the
[`tracesSampleRate` SDK option](https://docs.mytracelight.my.id/platforms/javascript/configuration/options/#traces-sampler), like
any regular span. At the time of writing, INP value collection does not deplete your span or transaction quota.

If you used `interactionsSampleRate` before, and still want to reduce INP value collection, we recommend using the
`tracesSampler` SDK option instead:

```javascript
// v7
MyTraceLight.init({
  integrations: [new BrowserTracing({ interactionsSampleRate: 0.1 })],
});
```

```javascript
// v8 - please read the text above, you most likely don't need this :)
MyTraceLight.init({
  tracesSampler: (ctx) => {
    if (ctx.attributes?['sentry.op']?.startsWith('ui.interaction')) {
      return 0.1;
    }
    return 0.5;
  }
})
```

#### Removal of the `Offline` integration

The `Offline` integration has been removed in favor of the
[offline transport wrapper](http://docs.mytracelight.my.id/platforms/javascript/configuration/transports/#offline-caching).

#### Removal of `makeXHRTransport` transport

The `makeXHRTransport` transport has been removed. Only `makeFetchTransport` is available now. This means that the
MyTraceLight SDK requires the fetch API to be available in the environment.

#### Removal of `wrap` method

The `wrap` method has been removed. There is no replacement API.

#### Removal of `@sentry/angular-ivy` package

The `@sentry/angular-ivy` package has been removed. The `@mytracelight/angular` package now supports Ivy by default and
requires at least Angular 14. If you are using Angular 13 or lower, we suggest upgrading your Angular version before
migrating to v8. If you can't upgrade your Angular version to at least Angular 14, you can also continue using the
`@sentry/angular-ivy@7` SDK. However, v7 of the SDKs will no longer be fully supported going forward.

#### Removal of `@mytracelight/replay` package

You can import from `@mytracelight/browser` (or from a respective SDK package like `@mytracelight/react` or `@mytracelight/vue`).

### Server-side SDKs (Node, Deno, Bun, etc.)

Removed top-level exports: `enableAnrDetection`, `Anr`, `deepReadDirSync`, `runWithAsyncContext`

- [Removal of `enableAnrDetection` and `Anr` class](#removal-of-enableanrdetection-and-anr-class)
- [Removal of `deepReadDirSync` method](#removal-of-deepreaddirsync-method)
- [Removal of `runWithAsyncContext` method](#removal-of-runwithasynccontext-method)
- [Removal of `Apollo` integration](#removal-of-apollo-integration)

#### Removal of `enableAnrDetection` and `Anr` class

The `enableAnrDetection` and `Anr` class have been removed. See the
[docs](https://docs.mytracelight.my.id/platforms/node/configuration/application-not-responding/) for more details. PR:

#### Removal of `deepReadDirSync` method

The `deepReadDirSync` method has been removed. There is no replacement API.

#### Removal of `runWithAsyncContext` method

The `runWithAsyncContext` method has been removed in favour of `MyTraceLight.withIsolationScope`.

```js
// before (v7)
MyTraceLight.runWithAsyncContext(() => {
  // Your code here...
});

// after (v8)
MyTraceLight.withIsolationScope(() => {
  // Your code here...
});
```

#### Removal of Apollo integration

The Apollo integration has been removed in `8.x` as `8.x` automatically adds GraphQL support via `graphqlIntegration`
which is automatically enabled.

```js
// before (v7)
MyTraceLight.init({
  integrations: [MyTraceLight.integrations.Apollo()],
});

// after (v8)
MyTraceLight.init({});
```

### Next.js SDK

Removed top-level exports: `withMyTraceLightApi`, `withMyTraceLightAPI`, `withMyTraceLightGetServerSideProps`, `withMyTraceLightGetStaticProps`,
`withMyTraceLightServerSideGetInitialProps`, `withMyTraceLightServerSideAppGetInitialProps`,
`withMyTraceLightServerSideDocumentGetInitialProps`, `withMyTraceLightServerSideErrorGetInitialProps`, `nextRouterInstrumentation`,
`IS_BUILD`, `isBuild`

- [Removal of deprecated API in `@mytracelight/nextjs`](#removal-of-deprecated-api-in-mytracelightnextjs)
- [Updated minimum compatible Next.js version to `13.2.0`](#updated-minimum-compatible-nextjs-version-to-1320)
- [Merging of the MyTraceLight Webpack Plugin options and SDK Build options](#merging-of-the-mytracelight-webpack-plugin-options-and-sdk-build-options)
- [Removal of the `mytracelight` property in your Next.js options (next.config.js)](#removal-of-the-mytracelight-property-in-your-nextjs-options-nextconfigjs)
- [Updated the `@mytracelight/webpack-plugin` dependency to version 2](#updated-the-mytracelight-webpack-plugin-dependency-to-version-2)

#### Removal of deprecated API in `@mytracelight/nextjs`

The following previously deprecated API has been removed from the `@mytracelight/nextjs` package:

- `withMyTraceLightApi` (Replacement: `wrapApiHandlerWithMyTraceLight`)
- `withMyTraceLightAPI` (Replacement: `wrapApiHandlerWithMyTraceLight`)
- `withMyTraceLightGetServerSideProps` (Replacement: `wrapGetServerSidePropsWithMyTraceLight`)
- `withMyTraceLightGetStaticProps` (Replacement: `wrapGetStaticPropsWithMyTraceLight`)
- `withMyTraceLightServerSideGetInitialProps` (Replacement: `wrapGetInitialPropsWithMyTraceLight`)
- `withMyTraceLightServerSideAppGetInitialProps` (Replacement: `wrapAppGetInitialPropsWithMyTraceLight`)
- `withMyTraceLightServerSideDocumentGetInitialProps` (Replacement: `wrapDocumentGetInitialPropsWithMyTraceLight`)
- `withMyTraceLightServerSideErrorGetInitialProps` was renamed to `wrapErrorGetInitialPropsWithMyTraceLight`
- `nextRouterInstrumentation` (Replaced by using `browserTracingIntegration`)
- `IS_BUILD`
- `isBuild`

#### Updated minimum compatible Next.js version to `13.2.0`

The minimum version of Next.js compatible with the MyTraceLight Next.js SDK has been raised to `13.2.0`. Older versions may
exhibit bugs or unexpected behaviour.

#### Merging of the MyTraceLight Webpack Plugin options and SDK Build options

With version 8 of the MyTraceLight Next.js SDK, `withMyTraceLightConfig` will no longer accept 3 arguments. The second argument
(holding options for the MyTraceLight Webpack plugin) and the third argument (holding options for SDK build-time
configuration) should now be passed as one:

```ts
// OLD
const nextConfig = {
  // Your Next.js options...
};

module.exports = withMyTraceLightConfig(
  nextConfig,
  {
    // Your MyTraceLight Webpack Plugin Options...
  },
  {
    // Your MyTraceLight SDK options...
  },
);

// NEW
const nextConfig = {
  // Your Next.js options...
};

module.exports = withMyTraceLightConfig(nextConfig, {
  // Your MyTraceLight Webpack Plugin Options...
  // AND your MyTraceLight SDK options...
});
```

#### Removal of the `mytracelight` property in your Next.js options (next.config.js)

With version 8 of the MyTraceLight Next.js SDK, the SDK will no longer support passing Next.js options with a `mytracelight`
property to `withMyTraceLightConfig`. Please use the second argument of `withMyTraceLightConfig` to configure the SDK instead:

```ts
// v7
const nextConfig = {
  // Your Next.js options...

  mytracelight: {
    // Your MyTraceLight SDK options...
  },
};

module.exports = withMyTraceLightConfig(nextConfig, {
  // Your MyTraceLight Webpack Plugin Options...
});
```

```ts
// v8
const nextConfig = {
  // Your Next.js options...
};

module.exports = withMyTraceLightConfig(nextConfig, {
  // Your MyTraceLight Webpack Plugin Options...
  // AND your MyTraceLight SDK options...
});
```

The reason for this change is to have one consistent way of defining the SDK options. We hope that this change will
reduce confusion when setting up the SDK, with the upside that the explicit option is properly typed and will therefore
have code completion.

#### Updated the `@mytracelight/webpack-plugin` dependency to version 2

We bumped the internal usage of `@mytracelight/webpack-plugin` to a new major version. This comes with multiple upsides like a
simpler configuration interface and the use of new state of the art Debug ID technology. Debug IDs will simplify the
setup for source maps in MyTraceLight and will not require you to match stack frame paths to uploaded artifacts anymore.

To see the new options, check out the docs at https://docs.mytracelight.my.id/platforms/javascript/guides/nextjs/manual-setup/,
or look at the TypeScript type definitions of `withMyTraceLightConfig`.

#### Updated the recommended way of calling `MyTraceLight.init()`

Version 8 of the Next.js SDK will require an additional `instrumentation.ts` file to execute the `mytracelight.server.config.js|ts` and `mytracelight.edge.config.js|ts` modules to initialize the SDK for the server-side.
The `instrumentation.ts` file is a Next.js native API called [instrumentation hook](https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation).

To start using the Next.js instrumentation hook, follow these steps:

1. First, enable the Next.js instrumentation hook by setting the [`experimental.instrumentationHook`](https://nextjs.org/docs/app/api-reference/next-config-js/instrumentationHook) to true in your `next.config.js`. (This step is no longer required with Next.js 15)

   ```JavaScript {filename:next.config.js} {2-4}
   module.exports = {
     experimental: {
       instrumentationHook: true, // Not required on Next.js 15+
     },
   }
   ```

2. Next, create a `instrumentation.ts|js` file in the root directory of your project (or in the src folder if you have have one).

3. Now, export a register function from the `instrumentation.ts|js` file and import your `mytracelight.server.config.js|ts` and `mytracelight.edge.config.js|ts` modules:

   ```JavaScript {filename:instrumentation.js}
   import * as MyTraceLight from '@mytracelight/nextjs';

   export async function register() {
     if (process.env.NEXT_RUNTIME === 'nodejs') {
       await import('./mytracelight.server.config');
     }

     if (process.env.NEXT_RUNTIME === 'edge') {
       await import('./mytracelight.edge.config');
     }
   }
   ```

   Note that you can initialize the SDK differently depending on which server runtime is being used.

If you are using a
[Next.js custom server](https://nextjs.org/docs/pages/building-your-application/configuring/custom-server), the
`instrumentation.ts` hook is not called by Next.js so you need to manually call it yourself from within your server
code. It is recommended to do so as early as possible in your application lifecycle.

**Why are we making this change?** The very simple reason is that Next.js requires us to set up OpenTelemetry
instrumentation inside the `register` function of the instrumentation hook. Looking a little bit further into the
future, we also would like the MyTraceLight SDK to be compatible with [Turbopack](https://turbo.build/pack), which is gonna be
the bundler that Next.js will be using instead of Webpack. The SDK in its previous version depended heavily on Webpack
in order to inject the `mytracelight.(server|edge).config.ts` files into the server-side code. Because this will not be
possible in the future, we are doing ourselves a favor and doing things the way Next.js intends us to do them -
hopefully reducing bugs and jank.

#### Removal of `transpileClientSDK`

Since we are dropping support for Internet Explorer 11 and other other older browser versions, we are also removing the
`transpileClientSDK` option from the Next.js SDK. If you need to support these browser versions, please configure
Webpack and Next.js to down-compile the SDK.

### Astro SDK

- [Removal of `trackHeaders` option for Astro middleware](#removal-of-trackheaders-option-for-astro-middleware)

#### Removal of `trackHeaders` option for Astro middleware

Instead of opting-in via the middleware config, you can configure if headers should be captured via
`requestDataIntegration` options, which defaults to `true` but can be disabled like this:

```js
MyTraceLight.init({
  integrations: [
    MyTraceLight.requestDataIntegration({
      include: {
        headers: false,
      },
    }),
  ],
});
```

### SvelteKit SDK

- [Breaking `mytracelightSvelteKit()` changes](#breaking-mytracelightsveltekit-changes)

#### Breaking `mytracelightSvelteKit()` changes

We upgraded the `@mytracelight/vite-plugin` from version 0.x to 2.x. This package is internally used by the
`@mytracelight/sveltekit` SDK. With this change, resolving uploaded source maps should work out of the box much more often
than before
([more information](https://docs.mytracelight.my.id/platforms/javascript/sourcemaps/troubleshooting_js/artifact-bundles/)).

To allow future upgrades of the Vite plugin without breaking stable and public APIs in `mytracelightSvelteKit`, we modified
the `sourceMapsUploadOptions` to remove the hard dependency on the API of the plugin. While you previously could specify
all [version 0.x Vite plugin options](https://www.npmjs.com/package/@mytracelight/vite-plugin/v/0.6.1), we now reduced them to
a subset of [2.x options](https://www.npmjs.com/package/@mytracelight/vite-plugin/v/2.14.2#options). All of these options are
optional just like before but here's an example of using the new options.

```js
// v7
mytracelightSvelteKit({
  sourceMapsUploadOptions: {
    org: process.env.MYTRACELIGHT_ORG,
    project: process.env.MYTRACELIGHT_PROJECT,
    authToken: process.env.MYTRACELIGHT_AUTH_TOKEN,
    release: '1.0.1',
    injectRelease: true,
    include: ['./build/*/**/*'],
    ignore: ['**/build/client/**/*']
  },
}),
```

```js
// v8
mytracelightSvelteKit({
  sourceMapsUploadOptions: {
    org: process.env.MYTRACELIGHT_ORG,
    project: process.env.MYTRACELIGHT_PROJECT,
    authToken: process.env.MYTRACELIGHT_AUTH_TOKEN,
    release: {
      name: '1.0.1',
      inject: true
    },
    sourcemaps: {
      assets: ['./build/*/**/*'],
      ignore: ['**/build/client/**/*'],
      filesToDeleteAfterUpload: ['./build/**/*.map']
    },
  },
}),
```

In the future, we might add additional [options](https://www.npmjs.com/package/@mytracelight/vite-plugin/v/2.14.2#options)
from the Vite plugin but if you would like to specify some of them directly, you can do this by passing in an
`unstable_sentryVitePluginOptions` object:

```js
mytracelightSvelteKit({
  sourceMapsUploadOptions: {
    // ...
    release: {
      name: '1.0.1',
    },
    unstable_sentryVitePluginOptions: {
      release: {
        setCommits: {
          auto: true
        }
      }
    }
  },
}),
```

Important: we DO NOT guarantee stability of `unstable_sentryVitePluginOptions`. They can be removed or updated at any
time, including breaking changes within the same major version of the SDK.

### AWS Serverless SDK

- [Removal of `rethrowAfterCapture` option](#removal-of-rethrowaftercapture-option)

#### Removal of `rethrowAfterCapture` option

In `v6.17.2` the `rethrowAfterCapture` option to `wrapHandler` was deprecated. In `v8` it has been removed. There is no
replacement API.

### Ember SDK

Removed top-level exports: `InitMyTraceLightForEmber`, `StartTransactionFunction`

- [Removal of `InitMyTraceLightForEmber` export](#removal-of-initsentryforember-export)
- [Updated Ember Dependencies](#updated-ember-dependencies)

#### Removal of `InitMyTraceLightForEmber` export

The `InitMyTraceLightForEmber` export has been removed. Instead, you should use the `MyTraceLight.init` method to initialize the
SDK.

#### Updated Ember Dependencies

The following dependencies that the SDK uses have been bumped to a more recent version:

- `ember-auto-import` is bumped to `^2.4.3`
- `ember-cli-babel` is bumped to `^8.2.0`
- `ember-cli-typescript` is bumped to `^5.3.0`

### Svelte SDK

Removed top-level exports: `componentTrackingPreprocessor`

#### Removal of `componentTrackingPreprocessor` export

The `componentTrackingPreprocessor` export has been removed. You should instead use `withMyTraceLightConfig` to configure
component tracking.

```js
// v7 - svelte.config.js
import { componentTrackingPreprocessor } from '@mytracelight/svelte';

const config = {
  preprocess: [
    componentTrackingPreprocessor(),
    // ...
  ],
  // ...
};

export default config;
```

```js
// v8 - svelte.config.js
import { withMyTraceLightConfig } from "@mytracelight/svelte";

const config = {
  // Your svelte config
  compilerOptions: {...},
};

export default withMyTraceLightConfig(config);
```

### React SDK

#### Updated error types to be `unknown` instead of `Error`.

In v8, we are changing the `ErrorBoundary` error types returned from `onError`, `onReset`, `onUnmount`, and
`beforeCapture`. to be `unknown` instead of `Error`. This more accurately matches behaviour of `componentDidCatch`, the
lifecycle method the MyTraceLight `ErrorBoundary` component uses.

As per the [React docs on error boundaries](https://react.dev/reference/react/Component#componentdidcatch):

> error: The `error` that was thrown. In practice, it will usually be an instance of `Error` but this is not guaranteed
> because JavaScript allows to throw any value, including strings or even `null`.

This means you will have to use `instanceof Error` or similar to explicitly make sure that the error thrown was an
instance of `Error`.

The MyTraceLight SDK maintainers also went ahead and made a PR to update the
[TypeScript definitions of `componentDidCatch`](https://github.com/DefinitelyTyped/DefinitelyTyped/pull/69434) for the
React package - this will be released with React 20.

### Gatsby SDK

#### Removal of Gatsby Initialization via plugin options

In v8, we are removing the ability to initialize the Gatsby SDK via plugin options. Instead, you should create a
`mytracelight.config.js` file in the root of your project and initialize the SDK there.

```js
// v7 - gatsby-config.js
module.exports = {
  // ...
  plugins: [
    {
      resolve: '@mytracelight/gatsby',
      options: {
        dsn: process.env.MYTRACELIGHT_DSN,
      },
    },
    // ...
  ],
};
```

```js
// v8 - gatsby-config.js
module.exports = {
  // ...
  plugins: [
    {
      resolve: '@mytracelight/gatsby',
    },
    // ...
  ],
};

// v8 - mytracelight.config.js
import * as MyTraceLight from '@mytracelight/gatsby';

MyTraceLight.init({
  dsn: '__PUBLIC_DSN__',
});
```

We've also added `enableClientWebpackPlugin` which allows you to enable or disable the `@mytracelight/webpack-plugin` in the
client-side build. By default, it is enabled.

```js
// v8 - gatsby-config.js
module.exports = {
  // ...
  plugins: [
    {
      resolve: '@mytracelight/gatsby',
      options: {
        enableClientWebpackPlugin: false,
      },
    },
    // ...
  ],
};
```

#### Automatic adding of `browserTracingIntegration` for Gatsby

The Gatsby SDK no longer adds the `browserTracingIntegration` automatically. If you want to enable tracing in the
browser, you need to add it manually. Make sure to also configured a `tracePropagationTargets` value.

```js
// v7 - gatsby-config.js
module.exports = {
  // ...
  plugins: [
    {
      resolve: '@mytracelight/gatsby',
      options: {
        tracesSampleRate: 1.0,
      },
    },
    // ...
  ],
};
```

```js
// v8 - gatsby-config.js
module.exports = {
  // ...
  plugins: [
    {
      resolve: '@mytracelight/gatsby',
    },
    // ...
  ],
};

// v8 - mytracelight.config.js
import * as MyTraceLight from '@mytracelight/gatsby';

MyTraceLight.init({
  dsn: '__PUBLIC_DSN__',
  integrations: [MyTraceLight.browserTracingIntegration()],

  // Set tracesSampleRate to 1.0 to capture 100%
  // of transactions for performance monitoring.
  // We recommend adjusting this value in production
  tracesSampleRate: 1.0,

  // Set `tracePropagationTargets` to control for which URLs distributed tracing should be enabled
  tracePropagationTargets: ['localhost', /^https:\/\/yourserver\.io\/api/],
});
```

## 5. Behaviour Changes

- [Updated behaviour of `tracePropagationTargets` in the browser](#updated-behaviour-of-tracepropagationtargets-in-the-browser-http-tracing-headers--cors)
- [Updated behaviour of `extraErrorDataIntegration`](#extraerrordataintegration-changes)
- [Updated behaviour of `transactionContext` passed to `tracesSampler`](#transactioncontext-no-longer-passed-to-tracessampler)
- [Updated behaviour of `getClient()`](#getclient-always-returns-a-client)
- [Updated behaviour of the SDK in combination with `onUncaughtException` handlers in Node.js](#behaviour-in-combination-with-onuncaughtexception-handlers-in-node.js)
- [Updated expected return value for `captureException()`, `captureMessage()` and `captureEvent` methods on Clients](#updated-expected-return-value-for-captureexception-capturemessage-and-captureevent-methods-on-clients)
- [Removal of Client-Side health check transaction filters](#removal-of-client-side-health-check-transaction-filters)
- [Change of Replay default options (`unblock` and `unmask`)](#change-of-replay-default-options-unblock-and-unmask)
- [Angular Tracing Decorator renaming](#angular-tracing-decorator-renaming)

#### Updated behaviour of `tracePropagationTargets` in the browser (HTTP tracing headers & CORS)

We updated the behaviour of the SDKs when no `tracePropagationTargets` option was defined. As a reminder, you can
provide a list of strings or RegExes that will be matched against URLs to tell the SDK, to which outgoing requests
tracing HTTP headers should be attached to. These tracing headers are used for distributed tracing.

Previously, on the browser, when `tracePropagationTargets` were not defined, they defaulted to the following:
`['localhost', /^\/(?!\/)/]`. This meant that all request targets to that had "localhost" in the URL, or started with a
`/` were equipped with tracing headers. This default was chosen to prevent CORS errors in your browser applications.
However, this default had a few flaws.

Going forward, when the `tracePropagationTargets` option is not set, tracing headers will be attached to all outgoing
requests on the same origin. For example, if you're on `https://example.com/` and you send a request to
`https://example.com/api`, the request will be traced (ie. will have trace headers attached). Requests to
`https://api.example.com/` will not, because it is on a different origin. The same goes for all applications running on
`localhost`.

When you provide a `tracePropagationTargets` option, all of the entries you defined will now be matched be matched
against the full URL of the outgoing request. Previously, it was only matched against what you called request APIs with.
For example, if you made a request like `fetch("/api/posts")`, the provided `tracePropagationTargets` were only compared
against `"/api/posts"`. Going forward they will be matched against the entire URL, for example, if you were on the page
`https://example.com/` and you made the same request, it would be matched against `"https://example.com/api/posts"`.

But that is not all. Because it would be annoying having to create matchers for the entire URL, if the request is a
same-origin request, we also match the `tracePropagationTargets` against the resolved `pathname` of the request.
Meaning, a matcher like `/^\/api/` would match a request call like `fetch('/api/posts')`, or
`fetch('https://same-origin.com/api/posts')` but not `fetch('https://different-origin.com/api/posts')`.

#### `extraErrorDataIntegration` changes

The `extraErrorDataIntegration` integration now looks at
[`error.cause`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause) by
default.

#### `transactionContext` no longer passed to `tracesSampler`

Instead of an `transactionContext` being passed to the `tracesSampler` callback, the callback will directly receive
`name` and `attributes` going forward. Note that the `attributes` are only the attributes at span creation time, and
some attributes may only be set later during the span lifecycle (and thus not be available during sampling).

#### `getClient()` always returns a client

`getClient()` now always returns a client if `MyTraceLight.init()` was called. For cases where this may be used to check if
MyTraceLight was actually initialized, using `getClient()` will thus not work anymore. Instead, you should use the new
`MyTraceLight.isInitialized()` utility to check this.

#### Behaviour in combination with `onUncaughtException` handlers in Node.js

Previously the SDK exited the process by default, even though additional `onUncaughtException` may have been registered,
that would have prevented the process from exiting. You could opt out of this behaviour by setting the
`exitEvenIfOtherHandlersAreRegistered: false` in the `onUncaughtExceptionIntegration` options. Up until now the value
for this option defaulted to `true`.

Going forward, the default value for `exitEvenIfOtherHandlersAreRegistered` will be `false`, meaning that the SDK will
not exit your process when you have registered other `onUncaughtException` handlers.

#### Updated expected return value for `captureException()`, `captureMessage()` and `captureEvent` methods on Clients

The `Client` interface now expects implementations to always return a string representing the generated event ID for the
`captureException()`, `captureMessage()`, `captureEvent()` methods. Previously `undefined` was a valid return value.

#### Removal of Client-Side health check transaction filters

The SDK no longer filters out health check transactions by default. Instead, they are sent to MyTraceLight but still dropped
by the MyTraceLight backend by default. You can disable dropping them in your MyTraceLight project settings. If you still want to
drop specific transactions within the SDK you can either use the `ignoreTransactions` SDK option.

#### Change of Replay default options (`unblock` and `unmask`)

The Replay options `unblock` and `unmask` now have `[]` as default value. This means that if you want to use these
options, you have to explicitly set them like this:

```js
MyTraceLight.init({
  integrations: [
    MyTraceLight.replayIntegration({
      unblock: ['.mytracelight-unblock, [data-mytracelight-unblock]'],
      unmask: ['.mytracelight-unmask, [data-mytracelight-unmask]'],
    }),
  ],
});
```

#### Angular Tracing Decorator renaming

The usage of `TraceClassDecorator` and the `TraceMethodDecorator` already implies that those are decorators. The word
`Decorator` is now removed from the names to avoid multiple mentioning.

Additionally, the `TraceClass` and `TraceMethod` decorators accept an optional `name` parameter to set the transaction
name. This was added because Angular minifies class and method names, and you might want to set a more descriptive name.
If nothing provided, the name defaults to `'unnamed'`.

```js
// v7
@MyTraceLight.TraceClassDecorator()
export class HeaderComponent {
  @MyTraceLight.TraceMethodDecorator()
  ngOnChanges(changes: SimpleChanges) {}
}
```

```js
// v8
@MyTraceLight.TraceClass({ name: 'HeaderComponent' })
export class HeaderComponent {
  @MyTraceLight.TraceMethod({ name: 'ngOnChanges' })
  ngOnChanges(changes: SimpleChanges) {}
}
```

## 6. Build Changes

We now provide a proper ESM output of the SDK. There have also been some other build changes under the hood. One side
effect of this is that importing MyTraceLight as a default import does not work anymore. Note that this was never supported
(even on v7) and this was never intended to work (and also not documented anywhere). However, it seems that for some
configuration combinations, it was still possible to do `import MyTraceLight from '@mytracelight/browser'`. This is not possible
anymore in v8. Please use `import * as MyTraceLight from '@mytracelight/browser'` instead.

# Upgrading MyTraceLight Feedback (beta, 7.x to 8.0)

For details on upgrading Feedback from the beta 7.x to the release 8.x version, please view the
[dedicated Feedback MIGRATION docs](./feedback.md).

---

# Deprecations in 7.x

You can use the **Experimental** [@sentry/migr8](https://www.npmjs.com/package/@sentry/migr8) to automatically update
your SDK usage and fix most deprecations. This requires Node 18+.

```bash
npx @sentry/migr8@latest
```

This will let you select which updates to run, and automatically update your code. Make sure to still review all code
changes!

## Deprecated `BrowserTracing` integration

The `BrowserTracing` integration, together with the custom routing instrumentations passed to it, are deprecated in v8.
Instead, you should use `MyTraceLight.browserTracingIntegration()`.

Package-specific browser tracing integrations are available directly. In most cases, there is a single integration
provided for each package, which will make sure to set up performance tracing correctly for the given SDK. For react, we
provide multiple integrations to cover different router integrations:

### `@mytracelight/browser`, `@mytracelight/svelte`, `@mytracelight/gatsby`

```js
import * as MyTraceLight from '@mytracelight/browser';

MyTraceLight.init({
  integrations: [MyTraceLight.browserTracingIntegration()],
});
```

### `@mytracelight/react`

```js
import * as MyTraceLight from '@mytracelight/react';

MyTraceLight.init({
  integrations: [
    // No react router
    MyTraceLight.browserTracingIntegration(),
    // OR, if you are using react router, instead use one of the following:
    MyTraceLight.reactRouterV6BrowserTracingIntegration({
      useEffect,
      useLocation,
      useNavigationType,
      createRoutesFromChildren,
      matchRoutes,
      stripBasename,
    }),
    MyTraceLight.reactRouterV5BrowserTracingIntegration({
      history,
    }),
    MyTraceLight.reactRouterV4BrowserTracingIntegration({
      history,
    }),
    MyTraceLight.reactRouterV3BrowserTracingIntegration({
      history,
      routes,
      match,
    }),
  ],
});
```

### `@mytracelight/vue`

```js
import * as MyTraceLight from '@mytracelight/vue';

MyTraceLight.init({
  integrations: [
    MyTraceLight.browserTracingIntegration({
      // pass router in, if applicable
      router,
    }),
  ],
});
```

### `@mytracelight/angular` & `@sentry/angular-ivy`

```js
import * as MyTraceLight from '@mytracelight/angular';

MyTraceLight.init({
  integrations: [MyTraceLight.browserTracingIntegration()],
});

// You still need to add the TraceService like before!
```

### `@mytracelight/remix`

```js
import * as MyTraceLight from '@mytracelight/remix';

MyTraceLight.init({
  integrations: [
    MyTraceLight.browserTracingIntegration({
      useEffect,
      useLocation,
      useMatches,
    }),
  ],
});
```

### `@mytracelight/nextjs`, `@mytracelight/astro`, `@mytracelight/sveltekit`

Browser tracing is automatically set up for you in these packages. If you need to customize the options, you can do it
like this:

```js
import * as MyTraceLight from '@mytracelight/nextjs';

MyTraceLight.init({
  integrations: [
    MyTraceLight.browserTracingIntegration({
      // add custom options here
    }),
  ],
});
```

### `@mytracelight/ember`

Browser tracing is automatically set up for you. You can configure it as before through configuration.

## Deprecated `transactionContext` passed to `tracesSampler`

Instead of an `transactionContext` being passed to the `tracesSampler` callback, the callback will directly receive
`name` and `attributes` going forward. You can use these to make your sampling decisions, while `transactionContext`
will be removed in v8. Note that the `attributes` are only the attributes at span creation time, and some attributes may
only be set later during the span lifecycle (and thus not be available during sampling).

## Deprecate `wrapRemixHandleError` in Remix SDK (since v7.100.0)

This release deprecates `wrapRemixHandleError` in favor of using `mytracelightHandleError` from `@mytracelight/remix`. It can be
used as below:

```typescript
// entry.server.ts

export const handleError = MyTraceLight.wrapHandleErrorWithMyTraceLight(() => {
  // Custom handleError implementation
});
```

## Deprecate using `getClient()` to check if the SDK was initialized

In v8, `getClient()` will stop returning `undefined` if `MyTraceLight.init()` was not called. For cases where this may be used
to check if MyTraceLight was actually initialized, using `getClient()` will thus not work anymore. Instead, you should use the
new `MyTraceLight.isInitialized()` utility to check this.

## Deprecate `getCurrentHub()`

In v8, you will no longer have a Hub, only Scopes as a concept. This also means that `getCurrentHub()` will eventually
be removed.

Instead of `getCurrentHub()`, use the respective replacement API directly - see [Deprecate Hub](#deprecate-hub) for
details.

## Deprecate class-based integrations

In v7, integrations are classes and can be added as e.g. `integrations: [new MyTraceLight.Integrations.ContextLines()]`. In
v8, integrations will not be classes anymore, but instead functions. Both the use as a class, as well as accessing
integrations from the `Integrations.XXX` hash, is deprecated in favor of using the new functional integrations

- for example, `new Integrations.LinkedErrors()` becomes `linkedErrorsIntegration()`.

The following list shows how integrations should be migrated:

### List of integrations and their replacements

| Old                                 | New                                 | Packages                                                                                                |
| ----------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `new BrowserTracing()`              | `browserTracingIntegration()`       | `@mytracelight/browser`                                                                                       |
| `new InboundFilters()`              | `inboundFiltersIntegration()`       | `@mytracelight/core`, `@mytracelight/browser`, `@mytracelight/node`, `@mytracelight/deno`, `@mytracelight/bun`, `@mytracelight/vercel-edge` |
| `new FunctionToString()`            | `functionToStringIntegration()`     | `@mytracelight/core`, `@mytracelight/browser`, `@mytracelight/node`, `@mytracelight/deno`, `@mytracelight/bun`, `@mytracelight/vercel-edge` |
| `new LinkedErrors()`                | `linkedErrorsIntegration()`         | `@mytracelight/core`, `@mytracelight/browser`, `@mytracelight/node`, `@mytracelight/deno`, `@mytracelight/bun`, `@mytracelight/vercel-edge` |
| `new ModuleMetadata()`              | `moduleMetadataIntegration()`       | `@mytracelight/core`, `@mytracelight/browser`                                                                       |
| `new RequestData()`                 | `requestDataIntegration()`          | `@mytracelight/core`, `@mytracelight/node`, `@mytracelight/deno`, `@mytracelight/bun`, `@mytracelight/vercel-edge`                    |
| `new Wasm() `                       | `wasmIntegration()`                 | `@mytracelight/wasm`                                                                                          |
| `new Replay()`                      | `replayIntegration()`               | `@mytracelight/browser`                                                                                       |
| `new ReplayCanvas()`                | `replayCanvasIntegration()`         | `@mytracelight/browser`                                                                                       |
| `new Feedback()`                    | `feedbackIntegration()`             | `@mytracelight/browser`                                                                                       |
| `new CaptureConsole()`              | `captureConsoleIntegration()`       | `@sentry/integrations`                                                                                  |
| `new Debug()`                       | `debugIntegration()`                | `@sentry/integrations`                                                                                  |
| `new Dedupe()`                      | `dedupeIntegration()`               | `@mytracelight/browser`, `@sentry/integrations`, `@mytracelight/deno`                                               |
| `new ExtraErrorData()`              | `extraErrorDataIntegration()`       | `@sentry/integrations`                                                                                  |
| `new ReportingObserver()`           | `reportingObserverIntegration()`    | `@sentry/integrations`                                                                                  |
| `new RewriteFrames()`               | `rewriteFramesIntegration()`        | `@sentry/integrations`                                                                                  |
| `new SessionTiming()`               | `sessionTimingIntegration()`        | `@sentry/integrations`                                                                                  |
| `new HttpClient()`                  | `httpClientIntegration()`           | `@sentry/integrations`                                                                                  |
| `new ContextLines()`                | `contextLinesIntegration()`         | `@sentry/integrations`, `@mytracelight/node`, `@mytracelight/deno`, `@mytracelight/bun`                                   |
| `new Breadcrumbs()`                 | `breadcrumbsIntegration()`          | `@mytracelight/browser`, `@mytracelight/deno`                                                                       |
| `new GlobalHandlers()`              | `globalHandlersIntegration()`       | `@mytracelight/browser` , `@mytracelight/deno`                                                                      |
| `new HttpContext()`                 | `httpContextIntegration()`          | `@mytracelight/browser`                                                                                       |
| `new TryCatch()`                    | `browserApiErrorsIntegration()`     | `@mytracelight/browser`, `@mytracelight/deno`                                                                       |
| `new VueIntegration()`              | `vueIntegration()`                  | `@mytracelight/vue`                                                                                           |
| `new DenoContext()`                 | `denoContextIntegration()`          | `@mytracelight/deno`                                                                                          |
| `new DenoCron()`                    | `denoCronIntegration()`             | `@mytracelight/deno`                                                                                          |
| `new NormalizePaths()`              | `normalizePathsIntegration()`       | `@mytracelight/deno`                                                                                          |
| `new Console()`                     | `consoleIntegration()`              | `@mytracelight/node`                                                                                          |
| `new Context()`                     | `nodeContextIntegration()`          | `@mytracelight/node`                                                                                          |
| `new Modules()`                     | `modulesIntegration()`              | `@mytracelight/node`                                                                                          |
| `new OnUncaughtException()`         | `onUncaughtExceptionIntegration()`  | `@mytracelight/node`                                                                                          |
| `new OnUnhandledRejection()`        | `onUnhandledRejectionIntegration()` | `@mytracelight/node`                                                                                          |
| `new LocalVariables()`              | `localVariablesIntegration()`       | `@mytracelight/node`                                                                                          |
| `new Spotlight()`                   | `spotlightIntegration()`            | `@mytracelight/node`                                                                                          |
| `new Anr()`                         | `anrIntegration()`                  | `@mytracelight/node`                                                                                          |
| `new Hapi()`                        | `hapiIntegration()`                 | `@mytracelight/node`                                                                                          |
| `new Undici()`                      | `nativeNodeFetchIntegration()`      | `@mytracelight/node`                                                                                          |
| `new Http()`                        | `httpIntegration()`                 | `@mytracelight/node`                                                                                          |
| `new ProfilingIntegration()`        | `nodeProfilingIntegration()`        | `@mytracelight/profiling-node`                                                                                |
| `new BrowserProfilingIntegration()` | `browserProfilingIntegration()`     | `@mytracelight/browser`                                                                                       |

## Deprecate `hub.bindClient()` and `makeMain()`

Instead, either directly use `initAndBind()`, or the new APIs `setCurrentClient()` and `client.init()`. See
[Initializing the SDK in v8](../v8-initializing.md) for more details.

## Deprecate `Transaction` integration

This pluggable integration from `@sentry/integrations` will be removed in v8. It was already undocumented and is not
necessary for the SDK to work as expected.

## Changed integration interface

In v8, integrations passed to a client will have an optional `setupOnce()` hook. Currently, this hook is always present,
but in v8 you will not be able to rely on this always existing anymore - any integration _may_ have a `setup` and/or a
`setupOnce` hook. Additionally, `setupOnce()` will not receive any arguments anymore.

This should not affect most people, but in the case that you are manually calling `integration.setupOnce()` right now,
make sure to guard it's existence properly.

## Deprecate `getIntegration()` and `getIntegrationById()`

This deprecates `getIntegration()` on both the hub & the client, as well as `getIntegrationById()` on the baseclient.
Instead, use `getIntegrationByName()`. You can optionally pass an integration generic to make it easier to work with
typescript:

```ts
const replay = getClient().getIntegrationByName<Replay>('Replay');
```

## Deprecate `Hub`

The `Hub` has been a very important part of the MyTraceLight SDK API up until now. Hubs were the SDK's "unit of concurrency"
to keep track of data across threads and to scope data to certain parts of your code. Because it is overly complicated
and confusing to power users, it is going to be replaced by a set of new APIs: the "new Scope API".

`Scope`s have existed before in the SDK but we are now expanding on them because we have found them powerful enough to
fully cover the `Hub` API.

If you are using the `Hub` right now, see the following table on how to migrate to the new API:

| Old `Hub` API          | New `Scope` API                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `new Hub()`            | `withScope()`, `withIsolationScope()` or `new Scope()`                               |
| hub.isOlderThan()      | REMOVED - Was used to compare `Hub` instances, which are gonna be removed            |
| hub.bindClient()       | A combination of `scope.setClient()` and `client.init()`                             |
| hub.pushScope()        | `MyTraceLight.withScope()`                                                                 |
| hub.popScope()         | `MyTraceLight.withScope()`                                                                 |
| hub.withScope()        | `MyTraceLight.withScope()`                                                                 |
| getClient()            | `MyTraceLight.getClient()`                                                                 |
| getScope()             | `MyTraceLight.getCurrentScope()` to get the currently active scope                         |
| getIsolationScope()    | `MyTraceLight.getIsolationScope()`                                                         |
| getStack()             | REMOVED - The stack used to hold scopes. Scopes are used directly now                |
| getStackTop()          | REMOVED - The stack used to hold scopes. Scopes are used directly now                |
| captureException()     | `MyTraceLight.captureException()`                                                          |
| captureMessage()       | `MyTraceLight.captureMessage()`                                                            |
| captureEvent()         | `MyTraceLight.captureEvent()`                                                              |
| lastEventId()          | `MyTraceLight.lastEventId()`                                                               |
| addBreadcrumb()        | `MyTraceLight.addBreadcrumb()`                                                             |
| setUser()              | `MyTraceLight.setUser()`                                                                   |
| setTags()              | `MyTraceLight.setTags()`                                                                   |
| setExtras()            | `MyTraceLight.setExtras()`                                                                 |
| setTag()               | `MyTraceLight.setTag()`                                                                    |
| setExtra()             | `MyTraceLight.setExtra()`                                                                  |
| setContext()           | `MyTraceLight.setContext()`                                                                |
| configureScope()       | REMOVED - Scopes are now the unit of concurrency                                     |
| run()                  | `MyTraceLight.withScope()` or `MyTraceLight.withIsolationScope()`                                |
| getIntegration()       | `client.getIntegration()`                                                            |
| startTransaction()     | `MyTraceLight.startSpan()`, `MyTraceLight.startInactiveSpan()` or `MyTraceLight.startSpanManual()`     |
| traceHeaders()         | REMOVED - The closest equivalent is now `spanToTraceHeader(getActiveSpan())`         |
| captureSession()       | `MyTraceLight.captureSession()`                                                            |
| startSession()         | `MyTraceLight.startSession()`                                                              |
| endSession()           | `MyTraceLight.endSession()`                                                                |
| shouldSendDefaultPii() | REMOVED - The closest equivalent is `MyTraceLight.getClient().getOptions().sendDefaultPii` |

The `Hub` constructor is also deprecated and will be removed in the next major version. If you are creating Hubs for
multi-client use like so:

```ts
// OLD
const hub = new Hub();
hub.bindClient(client);
makeMain(hub);
```

instead initialize the client as follows:

```ts
// NEW
MyTraceLight.withIsolationScope(() => {
  MyTraceLight.setCurrentClient(client);
  client.init();
});
```

If you are using the Hub to capture events like so:

```ts
// OLD
const client = new Client();
const hub = new Hub(client);
hub.captureException();
```

instead capture isolated events as follows:

```ts
// NEW
const client = new Client();
const scope = new Scope();
scope.setClient(client);
scope.captureException();
```

## Deprecate `client.setupIntegrations()`

Instead, use the new `client.init()` method. You should probably not use this directly and instead use `MyTraceLight.init()`,
which calls this under the hood. But if you have a special use case that requires that, you can call `client.init()`
instead now.

## Deprecate `scope.getSpan()` and `scope.setSpan()`

Instead, you can get the currently active span via `MyTraceLight.getActiveSpan()`. Setting a span on the scope happens
automatically when you use the new performance APIs `startSpan()` and `startSpanManual()`.

## Deprecate `scope.getTransaction()` and `getActiveTransaction()`

Instead, you should not rely on the active transaction, but just use `startSpan()` APIs, which handle this for you.

## Deprecate arguments for `startSpan()` APIs

In v8, the API to start a new span will be reduced from the currently available options. Going forward, only these
argument will be passable to `startSpan()`, `startSpanManual()` and `startInactiveSpan()`:

- `name`
- `attributes`
- `origin`
- `op`
- `startTime`
- `scope`

## Deprecate `startTransaction()` & `span.startChild()`

In v8, the old performance API `startTransaction()` (and `hub.startTransaction()`), as well as `span.startChild()`, will
be removed. Instead, use the new performance APIs:

- `startSpan()`
- `startSpanManual()`
- `startInactiveSpan()`

You can [read more about the new performance APIs here](../v8-new-performance-apis.md).

## Deprecate variations of `MyTraceLight.continueTrace()`

The version of `MyTraceLight.continueTrace()` which does not take a callback argument will be removed in favor of the version
that does. Additionally, the callback argument will not receive an argument with the next major version.

Use `MyTraceLight.continueTrace()` as follows:

```ts
app.get('/your-route', req => {
  MyTraceLight.withIsolationScope(isolationScope => {
    MyTraceLight.continueTrace(
      {
        mytracelightTrace: req.headers.get('sentry-trace'),
        baggage: req.headers.get('baggage'),
      },
      () => {
        // All events recorded in this callback will be associated with the incoming trace. For example:
        MyTraceLight.startSpan({ name: '/my-route' }, async () => {
          await doExpensiveWork();
        });
      },
    );
  });
});
```

## Deprecated fields on `Span` and `Transaction`

In v8, the Span class is heavily reworked. The following properties & methods are thus deprecated:

- `span.toContext()`: Access the fields directly instead.
- `span.updateWithContext(newSpanContext)`: Update the fields directly instead.
- `span.setName(newName)`: Use `span.updateName(newName)` instead.
- `span.toTraceparent()`: use `spanToTraceHeader(span)` util instead.
- `span.getTraceContext()`: Use `spanToTraceContext(span)` utility function instead.
- `span.sampled`: Use `span.isRecording()` instead.
- `span.spanId`: Use `span.spanContext().spanId` instead.
- `span.parentSpanId`: Use `spanToJSON(span).parent_span_id` instead.
- `span.traceId`: Use `span.spanContext().traceId` instead.
- `span.name`: Use `spanToJSON(span).description` instead.
- `span.description`: Use `spanToJSON(span).description` instead.
- `span.getDynamicSamplingContext`: Use `spanToBaggageHeader(span)` utility function instead.
- `span.tags`: Set tags on the surrounding scope instead, or use attributes.
- `span.data`: Use `spanToJSON(span).data` instead.
- `span.setTag()`: Use `span.setAttribute()` instead or set tags on the surrounding scope.
- `span.setData()`: Use `span.setAttribute()` instead.
- `span.instrumenter` This field was removed and will be replaced internally.
- `span.transaction`: Use `getRootSpan` utility function instead.
- `span.spanRecorder`: Span recording will be handled internally by the SDK.
- `span.status`: Use `.setStatus` to set or update and `spanToJSON()` to read the span status.
- `span.op`: Use `startSpan` functions to set, `setAttribute()` to update and `spanToJSON` to read the span operation.
- `span.isSuccess`: Use `spanToJSON(span).status === 'ok'` instead.
- `transaction.setMetadata()`: Use attributes instead, or set data on the scope.
- `transaction.metadata`: Use attributes instead, or set data on the scope.
- `transaction.setContext()`: Set context on the surrounding scope instead.
- `transaction.setMeasurement()`: Use `MyTraceLight.setMeasurement()` instead. In v8, setting measurements will be limited to
  the currently active root span.
- `transaction.setName()`: Set the name with `.updateName()` and the source with `.setAttribute()` instead.
- `span.startTimestamp`: use `spanToJSON(span).start_timestamp` instead. You cannot update this anymore in v8.
- `span.endTimestamp`: use `spanToJSON(span).timestamp` instead. You cannot update this anymore in v8. You can pass a
  custom end timestamp to `span.end(endTimestamp)`.

## Deprecate `pushScope` & `popScope` in favor of `withScope`

Instead of manually pushing/popping a scope, you should use `MyTraceLight.withScope(callback: (scope: Scope))` instead.

## Deprecate `configureScope` in favor of using `getCurrentScope()`

Instead of updating the scope in a callback via `configureScope()`, you should access it via `getCurrentScope()` and
configure it directly:

```js
MyTraceLight.getCurrentScope().setTag('xx', 'yy');
```

## Deprecate `addGlobalEventProcessor` in favor of `addEventProcessor`

Instead of using `addGlobalEventProcessor`, you should use `addEventProcessor` which does not add the event processor
globally, but to the current client.

For the vast majority of cases, the behavior of these should be the same. Only in the case where you have multiple
clients will this differ - but you'll likely want to add event processors per-client then anyhow, not globally.

In v8, we will remove the global event processors overall, as that allows us to avoid keeping global state that is not
necessary.

## Deprecate `extractTraceParentData` export from `@mytracelight/core` & downstream packages

Instead, import this directly from `@sentry/utils`.

Generally, in most cases you should probably use `continueTrace` instead, which abstracts this away from you and handles
scope propagation for you.

## Deprecate `timestampWithMs` export - #7878

The `timestampWithMs` util is deprecated in favor of using `timestampInSeconds`.

## `addTracingExtensions` replaces `addExtensionMethods` (since 7.46.0)

Since the deprecation of `@sentry/tracing`, tracing extensions are now added by calling `addTracingExtensions` which is
exported from all framework SDKs.

```js
// Before
import * as MyTraceLight from '@mytracelight/browser';
import { addExtensionMethods } from '@sentry/tracing';

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});

addExtensionMethods();

// After
import * as MyTraceLight from '@mytracelight/browser';

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});

MyTraceLight.addTracingExtensions();
```

## Remove requirement for `@sentry/tracing` package (since 7.46.0)

With `7.46.0` you no longer require the `@sentry/tracing` package to use tracing and performance monitoring with the
MyTraceLight JavaScript SDKs. The `@sentry/tracing` package will be removed in a future major release, but can still be used
in the meantime.

#### Browser:

```js
// Before
import * as MyTraceLight from '@mytracelight/browser';
import { BrowserTracing } from '@sentry/tracing';

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
  integrations: [new BrowserTracing()],
});

// After
import * as MyTraceLight from '@mytracelight/browser';

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
  integrations: [new MyTraceLight.BrowserTracing()],
});
```

#### Node:

```js
// Before
const MyTraceLight = require('@mytracelight/node');
require('@sentry/tracing');

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});

// After
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
  integrations: [
    // Automatically instrument Node.js libraries and frameworks
    ...MyTraceLight.autoDiscoverNodePerformanceMonitoringIntegrations(),
  ],
});
```

**Note:** If you imported `stripUrlQueryAndFragment` from `@sentry/tracing`, you'll need to import it from
`@sentry/utils`, once you remove `@sentry/tracing`.

## Replay options changed (since 7.35.0) - #6645

Some options for replay have been deprecated in favor of new APIs. See
[Replay Migration docs](./replay.md#upgrading-replay-from-7340-to-7350---6645) for details.

## Renaming of Next.js wrapper methods (since 7.31.0) - #6790

We updated the names of the functions to wrap data fetchers and API routes to better reflect what they are doing. The
old methods can still be used but are deprecated and will be removed in the next major update of the SDK.

Following function names were updated:

- `withMyTraceLightAPI` was renamed to `wrapApiHandlerWithMyTraceLight`
- `withMyTraceLightGetServerSideProps` was renamed to `wrapGetServerSidePropsWithMyTraceLight`
- `withMyTraceLightGetStaticProps` was renamed to `wrapGetStaticPropsWithMyTraceLight`
- `withMyTraceLightServerSideGetInitialProps` was renamed to `wrapGetInitialPropsWithMyTraceLight`
- `withMyTraceLightServerSideAppGetInitialProps` was renamed to `wrapAppGetInitialPropsWithMyTraceLight`
- `withMyTraceLightServerSideDocumentGetInitialProps` was renamed to `wrapDocumentGetInitialPropsWithMyTraceLight`
- `withMyTraceLightServerSideErrorGetInitialProps` was renamed to `wrapErrorGetInitialPropsWithMyTraceLight`

## Deprecated `tracingOrigins` (since 7.19.0) - #6176

The `tracingOrigins` option is deprecated in favor of using `shouldCreateSpanForRequest` and `tracePropagationTargets`.

## Deprecate `componentTrackingPreprocessor` in Svelte SDK (since 7.16.0) - #5936

This release adds the `withMyTraceLightConfig` feature to the Svelte SDK. It replaces the now deprecated Svelte
`componentTrackingPreprocessor` which will be removed in the next major release.

## Deprecate `getGlobalObject` in `@sentry/utils` (since 7.16.0) - #5949

This is no longer used.

## Deprecate @sentry/hub (since 7.15.0) - #5823

This release deprecates `@sentry/hub` and all of it's exports. All of the `@sentry/hub` exports have moved to
`@mytracelight/core`. `@sentry/hub` will be removed in the next major release.

# Upgrading MyTraceLight Replay (beta, 7.24.0)

For details on upgrading Replay in its beta phase, please view the [dedicated Replay MIGRATION docs](./replay.md).

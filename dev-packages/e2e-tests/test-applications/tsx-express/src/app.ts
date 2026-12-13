import * as MyTraceLight from '@mytracelight/node';

declare global {
  namespace globalThis {
    var transactionIds: string[];
  }
}

import { TRPCError, initTRPC } from '@trpc/server';
import * as trpcExpress from '@trpc/server/adapters/express';
import express from 'express';
import { z } from 'zod';
import { mcpRouter } from './mcp';

const app = express();
const port = 3030;

app.use(mcpRouter);

app.get('/test-success', function (req, res) {
  res.send({ version: 'v1' });
});

app.get('/test-log', function (req, res) {
  MyTraceLight.logger.debug('Accessed /test-log route');
  res.send({ message: 'Log sent' });
});

app.get('/test-param/:param', function (req, res) {
  res.send({ paramWas: req.params.param });
});

app.get('/test-transaction', function (req, res) {
  MyTraceLight.withActiveSpan(null, async () => {
    MyTraceLight.startSpan({ name: 'test-transaction', op: 'e2e-test' }, () => {
      MyTraceLight.startSpan({ name: 'test-span' }, () => undefined);
    });

    await MyTraceLight.flush();

    res.send({
      transactionIds: global.transactionIds || [],
    });
  });
});

app.get('/test-error', async function (req, res) {
  const exceptionId = MyTraceLight.captureException(new Error('This is an error'));

  await MyTraceLight.flush(2000);

  res.send({ exceptionId });
});

app.get('/test-exception/:id', function (req, _res) {
  throw new Error(`This is an exception with id ${req.params.id}`);
});

app.get('/test-local-variables-uncaught', function (req, res) {
  const randomVariableToRecord = Math.random();
  throw new Error(`Uncaught Local Variable Error - ${JSON.stringify({ randomVariableToRecord })}`);
});

app.get('/test-local-variables-caught', function (req, res) {
  const randomVariableToRecord = Math.random();

  let exceptionId: string;
  try {
    throw new Error('Local Variable Error');
  } catch (e) {
    exceptionId = MyTraceLight.captureException(e);
  }

  res.send({ exceptionId, randomVariableToRecord });
});

// @ts-ignore
app.use(function onError(err, req, res, next) {
  // The error id is attached to `res.mytracelight` to be returned
  // and optionally displayed to the user for support.
  res.statusCode = 500;
  res.end(res.mytracelight + '\n');
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

MyTraceLight.addEventProcessor(event => {
  global.transactionIds = global.transactionIds || [];

  if (event.type === 'transaction') {
    const eventId = event.event_id;

    if (eventId) {
      global.transactionIds.push(eventId);
    }
  }

  return event;
});

export const t = initTRPC.context<Context>().create();

const procedure = t.procedure.use(MyTraceLight.trpcMiddleware({ attachRpcInput: true }));

export const appRouter = t.router({
  getSomething: procedure.input(z.string()).query(opts => {
    return { id: opts.input, name: 'Bilbo' };
  }),
  createSomething: procedure.mutation(async () => {
    await new Promise(resolve => setTimeout(resolve, 400));
    return { success: true };
  }),
  crashSomething: procedure
    .input(z.object({ nested: z.object({ nested: z.object({ nested: z.string() }) }) }))
    .mutation(() => {
      throw new Error('I crashed in a trpc handler');
    }),
  badRequest: procedure.mutation(() => {
    throw new TRPCError({ code: 'BAD_REQUEST', cause: new Error('Bad Request') });
  }),
});

export type AppRouter = typeof appRouter;

const createContext = () => ({ someStaticValue: 'asdf' });
type Context = Awaited<ReturnType<typeof createContext>>;

app.use(
  '/trpc',
  trpcExpress.createExpressMiddleware({
    router: appRouter,
    createContext,
  }),
);

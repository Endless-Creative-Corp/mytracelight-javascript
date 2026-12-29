<p align="center"><strong>MyTraceLight</strong></p>

# MyTraceLight Session Replay Worker

Compression worker for MyTraceLight Session Replay.

By extracting this into a dedicated (private, internal) package, we can streamline the build of replay.

> [!NOTE]
> This is a private package used internally by MyTraceLight’s JavaScript SDKs. It is not part of the public API contract
> and may change at any time.

## Example Worker

You can find an example worker for if you want to self-host the compression worker in [/examples](./examples/).

This is generated from the actual source via `pnpm run build:examples`, which should be run manually whenever replay-worker
is updated.

## Documentation

- [Session Replay documentation](https://app.mytracelight.my.id/docs/platforms/javascript)

## Support

- [Report a bug](https://github.com/Endless-Creative-Corp/mytracelight-javascript/issues/new/choose)
- [Contributing](https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/main/CONTRIBUTING.md)

Licensed under the MIT License. See LICENSE for copyright notices.

try {
  let globalObject =
    'undefined' != typeof window
      ? window
      : 'undefined' != typeof global
        ? global
        : 'undefined' != typeof globalThis
          ? global
          : 'undefined' != typeof self
            ? self
            : {};

  let stack = new globalObject.Error().stack;

  if (stack) {
    globalObject._mytracelightDebugIds = globalObject._mytracelightDebugIds || {};
    globalObject._mytracelightDebugIds[stack] = '__MYTRACELIGHT_DEBUG_ID__';
    globalObject._mytracelightDebugIdIdentifier = 'mytracelight-dbid-__MYTRACELIGHT_DEBUG_ID__';
  }
} catch {}

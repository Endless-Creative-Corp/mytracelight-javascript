// Based on possible TypeError exceptions from https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch

// Network error (e.g. ad-blocked, offline, page does not exist, ...)
window.networkError = () => {
  fetch('http://mytracelight-test-external.io/does-not-exist');
};

window.networkErrorSubdomain = () => {
  fetch('http://subdomain.mytracelight-test-external.io/does-not-exist');
};

window.networkErrorWithPort = () => {
  fetch('http://mytracelight-test-external.io:3000/does-not-exist');
};

// Invalid header also produces TypeError
window.invalidHeaderName = () => {
  fetch('http://mytracelight-test-external.io/invalid-header-name', { headers: { 'C ontent-Type': 'text/xml' } });
};

// Invalid header value also produces TypeError
window.invalidHeaderValue = () => {
  fetch('http://mytracelight-test-external.io/invalid-header-value', { headers: ['Content-Type', 'text/html', 'extra'] });
};

// Invalid URL scheme
window.invalidUrlScheme = () => {
  fetch('blub://mytracelight-test-external.io/invalid-scheme');
};

// URL includes credentials
window.credentialsInUrl = () => {
  fetch('https://user:password@mytracelight-test-external.io/credentials-in-url');
};

// Invalid mode
window.invalidMode = () => {
  fetch('https://mytracelight-test-external.io/invalid-mode', { mode: 'navigate' });
};

// Invalid request method
window.invalidMethod = () => {
  fetch('http://mytracelight-test-external.io/invalid-method', { method: 'CONNECT' });
};

// No-cors mode with cors-required method
window.noCorsMethod = () => {
  fetch('http://mytracelight-test-external.io/no-cors-method', { mode: 'no-cors', method: 'PUT' });
};

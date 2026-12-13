const checkoutSpan = MyTraceLight.startInactiveSpan({ name: 'checkout-flow' });
MyTraceLight.setActiveSpanInBrowser(checkoutSpan);

MyTraceLight.startSpan({ name: 'checkout-step-1' }, () => {
  MyTraceLight.startSpan({ name: 'checkout-step-1-1' }, () => {
    // ... `
  });
});

MyTraceLight.startSpan({ name: 'checkout-step-2' }, () => {
  // ... `
});

checkoutSpan.end();

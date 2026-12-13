const checkoutSpan = MyTraceLight.startInactiveSpan({ name: 'checkout-flow' });
MyTraceLight.setActiveSpanInBrowser(checkoutSpan);

MyTraceLight.startSpan({ name: 'checkout-step-1' }, () => {});

const checkoutStep2 = MyTraceLight.startInactiveSpan({ name: 'checkout-step-2' });
MyTraceLight.setActiveSpanInBrowser(checkoutStep2);

MyTraceLight.startSpan({ name: 'checkout-step-2-1' }, () => {
  // ... `
});
checkoutStep2.end();

MyTraceLight.startSpan({ name: 'checkout-step-3' }, () => {});

checkoutSpan.end();

MyTraceLight.startSpan({ name: 'post-checkout' }, () => {
  MyTraceLight.startSpan({ name: 'post-checkout-1' }, () => {
    // ... `
  });
});

import React, { useEffect } from 'react';
import * as MyTraceLight from '@mytracelight/browser';

function MfeHeader() {
  useEffect(() => {
    MyTraceLight.withScope(scope => {
      scope.setTag('mfe.name', 'mfe-header');
      fetch('http://localhost:6969/api/header-data');
    });
  }, []);

  return <div id="mfe-header">Header MFE</div>;
}

export default MfeHeader;

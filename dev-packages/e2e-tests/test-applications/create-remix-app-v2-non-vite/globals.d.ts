interface Window {
  recordedTransactions?: string[];
  capturedExceptionId?: string;
  ENV: {
    MYTRACELIGHT_DSN: string;
  };
}

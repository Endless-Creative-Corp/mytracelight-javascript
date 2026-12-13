window._reportDialogLoaded = false;
MyTraceLight.showReportDialog({
  eventId: 'test_id',
  onLoad: () => {
    window._reportDialogLoaded = true;
  },
});

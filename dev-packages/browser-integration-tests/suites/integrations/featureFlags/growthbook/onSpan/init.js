import * as MyTraceLight from '@mytracelight/browser';

window.GrowthBook = class {
  constructor() {
    this._onFlags = Object.create(null);
    this._featureValues = Object.create(null);
  }

  isOn(featureKey) {
    return !!this._onFlags[featureKey];
  }

  getFeatureValue(featureKey, defaultValue) {
    return Object.prototype.hasOwnProperty.call(this._featureValues, featureKey)
      ? this._featureValues[featureKey]
      : defaultValue;
  }

  __setOn(featureKey, value) {
    this._onFlags[featureKey] = !!value;
  }

  __setFeatureValue(featureKey, value) {
    this._featureValues[featureKey] = value;
  }
};

window.MyTraceLight = MyTraceLight;
window.mytracelightGrowthBookIntegration = MyTraceLight.growthbookIntegration({ growthbookClass: window.GrowthBook });

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  tracesSampleRate: 1.0,
  integrations: [
    window.mytracelightGrowthBookIntegration,
    MyTraceLight.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
  ],
});

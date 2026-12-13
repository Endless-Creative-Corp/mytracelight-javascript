import Application from '@ember/application';
import * as MyTraceLight from '@mytracelight/ember';
import config from 'ember-embroider/config/environment';
import loadInitializers from 'ember-load-initializers';
import Resolver from 'ember-resolver';

MyTraceLight.init({
  dsn: config.mytracelightDsn,
  tracesSampleRate: 1,
  replaysSessionSampleRate: 1,
  replaysOnErrorSampleRate: 1,
  tracePropagationTargets: ['localhost', 'doesntexist.example'],
  tunnel: `http://localhost:3031/`, // proxy server
});
export default class App extends Application {
  modulePrefix = config.modulePrefix;
  podModulePrefix = config.podModulePrefix;
  Resolver = Resolver;
}

loadInitializers(App, config.modulePrefix);

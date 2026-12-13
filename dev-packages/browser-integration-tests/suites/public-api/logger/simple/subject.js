MyTraceLight.logger.trace('test trace');
MyTraceLight.logger.debug('test debug');
MyTraceLight.logger.info('test info');
MyTraceLight.logger.warn('test warn');
MyTraceLight.logger.error('test error');
MyTraceLight.logger.fatal('test fatal');

const formattedMessage = (message, stringArg, boolArg, numberArg) => {
  return MyTraceLight.logger.fmt`test ${message} ${stringArg} ${boolArg} ${numberArg}`;
};

MyTraceLight.logger.trace(formattedMessage('trace', 'stringArg', false, 123));
MyTraceLight.logger.debug(formattedMessage('debug', 'stringArg', false, 123));
MyTraceLight.logger.info(formattedMessage('info', 'stringArg', false, 123));
MyTraceLight.logger.warn(formattedMessage('warn', 'stringArg', false, 123));
MyTraceLight.logger.error(formattedMessage('error', 'stringArg', false, 123));
MyTraceLight.logger.fatal(formattedMessage('fatal', 'stringArg', false, 123));

MyTraceLight.flush();

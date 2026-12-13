import * as MyTraceLight from '@mytracelight/nextjs';
import Error from 'next/error';

const CustomErrorComponent = props => {
  return <Error statusCode={props.statusCode} />;
};

CustomErrorComponent.getInitialProps = async contextData => {
  // In case this is running in a serverless function, await this in order to give MyTraceLight
  // time to send the error before the lambda exits
  await MyTraceLight.captureUnderscoreErrorException(contextData);

  // This will contain the status code of the response
  return Error.getInitialProps(contextData);
};

export default CustomErrorComponent;

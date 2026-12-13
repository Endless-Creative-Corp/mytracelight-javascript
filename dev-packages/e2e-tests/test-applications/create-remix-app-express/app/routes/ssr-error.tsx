export default function SSRError() {
  const data = ['err'].map(() => {
    throw new Error('MyTraceLight SSR Test Error');
  });

  return <div>{data}</div>;
}

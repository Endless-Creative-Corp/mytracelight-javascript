export async function load() {
  let x: unknown = 'foo';
  return {
    // this angle bracket type assertion threw an auto instrumentation error
    msg: <string>x,
  };
}

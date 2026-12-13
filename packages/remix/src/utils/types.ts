// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type MyTraceLightMetaArgs<MetaFN extends (...args: any[]) => any> = Parameters<MetaFN>[0] & {
  data: {
    mytracelightTrace: string;
    mytracelightBaggage: string;
  };
};

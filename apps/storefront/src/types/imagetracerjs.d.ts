declare module "imagetracerjs" {
  const tracer:{imagedataToTracedata(image:{data:Uint8ClampedArray;width:number;height:number},options:Record<string,unknown>):unknown};
  export default tracer;
}

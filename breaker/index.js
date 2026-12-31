// Breaker: sets App's concurrency to zero. It has its own folder because with InlineCode
// `aws cloudformation package` uploads the entire project to S3.
const { Lambda } = require('@aws-sdk/client-lambda');
exports.handler = async (event) => {
  console.log('Spengo Fiches:', event.alarmData?.alarmName);
  await new Lambda().putFunctionConcurrency({ FunctionName: process.env.TARGET, ReservedConcurrentExecutions: 0 });
};

// Interruttore: porta a zero le esecuzioni di App. Sta in una cartella sua perché con InlineCode
// `aws cloudformation package` carica su S3 l'intero progetto.
const { Lambda } = require('@aws-sdk/client-lambda');
exports.handler = async (event) => {
  console.log('Spengo Fiches:', event.alarmData?.alarmName);
  await new Lambda().putFunctionConcurrency({ FunctionName: process.env.TARGET, ReservedConcurrentExecutions: 0 });
};

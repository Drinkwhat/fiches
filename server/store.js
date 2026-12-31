// One table = one item. `version` keeps two simultaneous moves from overwriting each other.
const TTL_DAYS = 30;

function memoryStore() {
  const items = new Map();
  return {
    async get(code) {
      return items.has(code) ? JSON.parse(items.get(code)) : null;
    },
    async save(table, expected) {
      const current = items.has(table.code) ? JSON.parse(items.get(table.code)).version : null;
      if (current !== expected) return false;
      items.set(table.code, JSON.stringify(table));
      return true;
    },
  };
}

function dynamoStore(TableName, config = {}) {
  // The SDK is already included in Lambda's Node.js runtime.
  const { DynamoDB } = require('@aws-sdk/client-dynamodb');
  const db = new DynamoDB(config);
  return {
    async get(code) {
      const { Item } = await db.getItem({ TableName, Key: { code: { S: code } }, ConsistentRead: true });
      return Item ? JSON.parse(Item.data.S) : null;
    },
    async save(table, expected) {
      try {
        await db.putItem({
          TableName,
          Item: {
            code: { S: table.code },
            version: { N: String(table.version) },
            data: { S: JSON.stringify(table) },
            expires: { N: String(Math.floor(Date.now() / 1000) + TTL_DAYS * 86400) },
          },
          ...(expected === null
            ? { ConditionExpression: 'attribute_not_exists(#c)', ExpressionAttributeNames: { '#c': 'code' } }
            : {
                ConditionExpression: '#v = :v',
                ExpressionAttributeNames: { '#v': 'version' },
                ExpressionAttributeValues: { ':v': { N: String(expected) } },
              }),
        });
        return true;
      } catch (e) {
        if (e.name === 'ConditionalCheckFailedException') return false;
        throw e;
      }
    },
  };
}

module.exports = { memoryStore, dynamoStore };

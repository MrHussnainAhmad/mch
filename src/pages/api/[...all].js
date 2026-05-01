const { createApp } = require('../../../server/app');
const { initializeServer } = require('../../../server/bootstrap');

const app = createApp();

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
};

export default async function handler(req, res) {
  await initializeServer();
  return app(req, res);
}


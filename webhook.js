const wrap = require('../lib/adapter');
exports.handler = wrap(require('../../api/webhook.js'));

const wrap = require('../lib/adapter');
exports.handler = wrap(require('../../api/upsell.js'));

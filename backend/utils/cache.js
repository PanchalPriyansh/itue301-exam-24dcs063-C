const NodeCache = require('node-cache');

// One shared in-memory cache for the process, 60-second default TTL.
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

// Single key for the doctor list, so invalidation is one cache.del() call.
const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = { cache, DOCTORS_CACHE_KEY };

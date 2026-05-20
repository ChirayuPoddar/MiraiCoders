const cron = require('node-cron');
const { syncAllStudents } = require('../services/syncService');

let task;

exports.startSyncScheduler = () => {
  if (task) return task;
  task = cron.schedule('0 */6 * * *', async () => {
    try {
      const results = await syncAllStudents();
      const synced = results.filter((result) => result.ok).length;
      console.log(`Mirai sync completed: ${synced}/${results.length} stale profiles refreshed.`);
    } catch (error) {
      console.error('Mirai sync failed:', error.message);
    }
  });
  return task;
};

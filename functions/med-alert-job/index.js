'use strict';

const catalyst = require('zcatalyst-sdk-node');

// Job function triggered by:
//   - daily cron  (trigger_type = 'daily')  → marks dose as 'due'
//   - snooze cron (trigger_type = 'snooze') → marks dose as 'due' then self-deletes the snooze cron
module.exports = async (jobRequest, context) => {
  try {
    // Non-HTTP functions must initialize with context, not jobRequest
    const catalystApp = catalyst.initialize(context);

    const user_id = jobRequest.getJobParam('user_id');
    const dose_time_id = jobRequest.getJobParam('dose_time_id');
    const label = jobRequest.getJobParam('label');
    const trigger_type = jobRequest.getJobParam('trigger_type');
    const snooze_cron_name = jobRequest.getJobParam('snooze_cron_name');

    if (!user_id || !dose_time_id) {
      console.log('med-alert-job: missing params, skipping');
      context.closeWithSuccess();
      return;
    }

    // Find the DoseTime row and mark it as 'due'
    const zcql = catalystApp.zcql();
    const result = await zcql.executeZCQLQuery(
      `SELECT ROWID FROM DoseTimes WHERE dose_time_id = '${dose_time_id}' AND user_id = '${user_id}'`
    );

    if (!result || result.length === 0) {
      console.log(`med-alert-job: no row found for dose_time_id=${dose_time_id}`);
      context.closeWithSuccess();
      return;
    }

    const rowId = result[0].DoseTimes.ROWID;
    const table = catalystApp.datastore().table('DoseTimes');
    await table.updateRow({ ROWID: rowId, status: 'due' });

    console.log(`med-alert-job: [${trigger_type}] marked dose_time_id=${dose_time_id} (${label}) as due`);

    // Snooze crons are one-time — self-delete to avoid re-firing
    if (trigger_type === 'snooze' && snooze_cron_name) {
      try {
        await catalystApp.jobScheduling().CRON.deleteCron(snooze_cron_name);
        console.log(`med-alert-job: deleted snooze cron ${snooze_cron_name}`);
      } catch (err) {
        console.warn(`med-alert-job: could not delete snooze cron:`, err.message);
      }
    }

    context.closeWithSuccess();
  } catch (err) {
    console.error('med-alert-job error:', err);
    context.closeWithFailure();
  }
};

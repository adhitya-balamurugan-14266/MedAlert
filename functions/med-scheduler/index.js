'use strict';

const express = require('express');
const catalyst = require('zcatalyst-sdk-node');

const app = express();
app.use(express.json());

// POST /schedule  — create a recurring daily cron for a dose time
// Body: { dose_time_id, medication_id, user_id, medication_name, dosage, label, hour, minute }
app.post('/schedule', async (req, res) => {
  try {
    const catalystApp = catalyst.initialize(req);
    const { dose_time_id, medication_id, user_id, medication_name, dosage, label, hour, minute } = req.body;

    if (!dose_time_id || !medication_id || !user_id || hour == null || minute == null) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const idSlice = dose_time_id.slice(-15);
    const cronName = `d_${idSlice}`;
    const jobScheduling = catalystApp.jobScheduling();

    // Delete any existing cron for this dose (handles re-schedule on edit)
    try {
      await jobScheduling.CRON.deleteCron(cronName);
    } catch (_) {
      // No existing cron — that's fine
    }

    const cronDetails = {
      cron_name: cronName,
      cron_status: true,
      cron_type: 'Calendar',
      cron_detail: {
        hour: Number(hour),
        minute: Number(minute),
        second: 0,
        repetition_type: 'daily',
      },
      job_meta: {
        job_name: `j_${idSlice}`,
        target_type: 'Function',
        target_name: 'med-alert-job',
        jobpool_name: 'medalertpool',
        params: {
          user_id,
          medication_id,
          dose_time_id,
          medication_name,
          dosage,
          label,
          trigger_type: 'daily',
        },
      },
    };

    const created = await jobScheduling.CRON.createCron(cronDetails);
    return res.status(200).json({ success: true, cron_name: cronName, details: created });
  } catch (err) {
    console.error('create-cron error:', err);
    return res.status(500).json({ error: String(err.message || err) });
  }
});

// POST /snooze  — create a one-time cron expression cron that fires after snooze expires
// Body: { dose_time_id, medication_id, user_id, medication_name, dosage, label, snoozed_until }
app.post('/snooze', async (req, res) => {
  try {
    const catalystApp = catalyst.initialize(req);
    const { dose_time_id, medication_id, user_id, medication_name, dosage, label, snoozed_until } = req.body;

    if (!dose_time_id || !user_id || !snoozed_until) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const idSlice = dose_time_id.slice(-15);
    const snoozeCronName = `s_${idSlice}`;
    const jobScheduling = catalystApp.jobScheduling();

    // Delete any existing snooze cron for this dose (handles re-snooze)
    try {
      await jobScheduling.CRON.deleteCron(snoozeCronName);
    } catch (_) {
      // No existing snooze cron — that's fine
    }

    // Build a native one-time cron using UNIX timestamp (seconds)
    const timeOfExecution = String(Math.floor(new Date(snoozed_until).getTime() / 1000));

    const cronDetails = {
      cron_name: snoozeCronName,
      cron_status: true,
      cron_type: 'OneTime',
      cron_detail: {
        time_of_execution: timeOfExecution,
      },
      job_meta: {
        job_name: `sj_${idSlice.slice(-14)}`,
        target_type: 'Function',
        target_name: 'med-alert-job',
        jobpool_name: 'medalertpool',
        params: {
          user_id,
          medication_id,
          dose_time_id,
          medication_name,
          dosage,
          label,
          trigger_type: 'snooze',
          snooze_cron_name: snoozeCronName,
        },
      },
    };

    const created = await jobScheduling.CRON.createCron(cronDetails);
    return res.status(200).json({ success: true, cron_name: snoozeCronName, details: created });
  } catch (err) {
    console.error('create-snooze-cron error:', err);
    return res.status(500).json({ error: String(err.message || err) });
  }
});

// DELETE /schedule/:cronName  — remove a dose time cron
app.delete('/schedule/:cronName', async (req, res) => {
  try {
    const catalystApp = catalyst.initialize(req);
    const { cronName } = req.params;

    const jobScheduling = catalystApp.jobScheduling();
    await jobScheduling.CRON.deleteCron(cronName);
    return res.status(200).json({ success: true, deleted: cronName });
  } catch (err) {
    console.error('delete-cron error:', err);
    return res.status(500).json({ error: String(err.message || err) });
  }
});

module.exports = app;

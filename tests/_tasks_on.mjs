// Import FIRST in a test of Tasks, task reminders or the hourly mail search: those parts are switched off for now (TOOLS_PAUSED in work/server/_missed.mjs,
// MAIL_OFF in work/server/_jobsapi.mjs), and this turns them on before the server code loads, so the code stays tested for when the switch comes back on.
process.env.FWB_TASKS_ON = '1';

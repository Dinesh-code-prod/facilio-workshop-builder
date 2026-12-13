/* Switches for parts of the app that are built but not shown. A switch set to false hides its pages everywhere (menu, tabs, search, buttons, guides); set it to true to show them again.
   Nothing is deleted: the code, the saved records and the connector tools stay as they are. A link, bookmark or saved layout that names a hidden page lands on the Dashboard
   (V.hubRoute in src/workshubs.js), and Tabs & Layouts only lists what navBase lets through, so no layout can bring a hidden page back. Copies and how to restore: archive/hidden-tabs/README.md.
   1 Dec 2026 (user): the Studio is for the Facilio team only for now, so the customer side, the showcase pages and the opening animations are off; Tasks, Tickets,
   Support Desk and Customer mail are off (Jira and Support Desk do that work); Tabs & Layouts is off; the admin Dashboard and Discover more are off.
   2 Dec 2026 (user): Tasks are back, for whoever wants them, with Excel and Jira CSV import, export and an Open in Jira button; Tickets, Support Desk and Customer mail stay off,
   and Otto tells the assignee when a task is assigned, due soon or overdue; the daily stage task run stays off (TOOLS_PAUSED in work/server/_missed.mjs).
   13 Dec 2026 (user): Tabs & Layouts is back on, so the team can change the menu and tabs; the default stays NAV in src/shell.js (the order the team works in). */
(function (root) {
  'use strict';
  const V = root.FWBViews = root.FWBViews || {};
  V.FEATURES = Object.assign({ orgPackage: false, customerSide: false, showcase: false, intros: false, taskTools: false, layouts: true, adminPortfolio: false }, V.FEATURES);
  const HIDDEN_WITH = {
    orgPackage: ['cfginputs', 'pkgan', 'orgpkg'],
    customerSide: ['custintro', 'prepare', 'learnlib', 'integguide', 'guide', 'portal', 'custpreview'],
    showcase: ['seefacilio', 'dashboards', 'explore', 'demokit', 'adm_discover'],
    intros: ['openingintro', 'roadmap', 'discoverlogin', 'loginflow'],   // 'welcome' (See how Delivery Studio helps, the road journey) is back on the sign-in page (user, 1 Dec 2026)
    taskTools: ['mailtab', 'supportdesk', 'tickets'],
    layouts: ['workspace'],
    adminPortfolio: ['adm_dashboard']
  };
  V.featureHidden = view => (!V.FEATURES.layouts && /^cx_/.test(String(view || ''))) || Object.keys(HIDDEN_WITH).some(k => !V.FEATURES[k] && HIDDEN_WITH[k].includes(view));   // custom pages (cx_...) belong to Tabs & Layouts
  V.FEATURE_VIEWS = HIDDEN_WITH;
})(typeof window !== 'undefined' ? window : globalThis);

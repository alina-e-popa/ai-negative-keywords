/**
 * AI-Assisted Negative Keywords — Apply approved negatives (single account)
 *
 * WHAT IT DOES
 *   Adds to your account the negatives you approved in the Sheet made by negative-keyword-suggestions.js.
 *   This is the ONLY script of the pair that CHANGES your account.
 *
 *   It applies a row only if "Apply" is ticked AND "Status" is empty. For each such row it adds
 *   "Negative keyword" with "Match type" (EXACT / PHRASE / BROAD) at "Level":
 *     ad group     — on the ad group where the term appeared
 *     campaign     — on the campaign where the term appeared (works for Performance Max too)
 *     account      — in the account-level negative keyword list (it must already exist in the account)
 *     list:Name    — in an existing negative keyword list, by its exact name, e.g. list:Brand Negatives
 *   The result goes to "Status": "Applied <date>" or "ERROR: ...". Rows with a Status are never touched
 *   again; to retry a row with an error, fix it and clear its Status.
 *
 * HUMAN REVIEW
 *   Rows the AI labeled "irrelevant" may arrive pre-ticked. Review every ticked row before running this.
 *   Run it MANUALLY, never on a schedule. Click Preview first: it only logs what would be added and
 *   writes nothing to the Sheet. Then click Run.
 *
 * INSTALL
 *   Google Ads > Tools > Bulk actions > Scripts > + (same account as the suggestions script) >
 *   paste this file > set spreadsheetUrl below > Authorize > Preview > Run. Full guide: README.md
 *
 * MIT License — provided as-is, without warranty. You are responsible for every change to your account.
 */

// =====================================================================================
// CONFIG — the only part you need to edit
// =====================================================================================

var CONFIG = {
  // The same Google Sheet URL as in negative-keyword-suggestions.js.
  spreadsheetUrl: ''
};

// =====================================================================================
// You don't need to change anything below this line.
// =====================================================================================

var TAB_NAME = 'Search terms';
var LIST_PREFIX = 'list:';
var MATCH_TYPES = ['EXACT', 'PHRASE', 'BROAD'];

// Row layout — must stay identical to negative-keyword-suggestions.js.
var HEADER = [
  'Apply', 'Level', 'Match type', 'Negative keyword', 'Status', 'AI intent', 'AI reason',
  'Search term', 'Campaign', 'Campaign type', 'Ad group', 'Impressions', 'Clicks', 'Cost',
  'Avg. CPC', 'Conversions', 'Cost / conv.', 'First seen', 'Last seen', 'Campaign ID', 'Ad group ID'
];
var COL = { APPLY: 0, LEVEL: 1, MATCH: 2, TEXT: 3, STATUS: 4, TERM: 7, CAMPAIGN_ID: 19, AD_GROUP_ID: 20 };

// ===================================== MAIN =====================================

function main() {
  if (typeof AdsManagerApp !== 'undefined') {
    throw new Error('This script works in a single Google Ads account, not in a manager (MCC) account.');
  }
  var sheet = openTab();
  var account = AdsApp.currentAccount();
  var context = {
    customer: 'customers/' + account.getCustomerId().replace(/-/g, ''),
    today: Utilities.formatDate(new Date(), account.getTimeZone(), 'yyyy-MM-dd'),
    preview: AdsApp.getExecutionInfo().isPreview(),
    sharedSets: null
  };
  Logger.log(account.getName() + ' (' + account.getCustomerId() + ')' +
    (context.preview ? ' — PREVIEW: nothing is added and nothing is written to the Sheet' : ''));

  var lastRow = sheet.getLastRow();
  var rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, HEADER.length).getValues() : [];
  var statuses = rows.map(function (row) { return [row[COL.STATUS]]; });
  var applied = 0;
  var failed = 0;

  rows.forEach(function (row, i) {
    if (row[COL.APPLY] !== true || row[COL.STATUS] !== '') return;

    var status = applyRow(row, context);
    Logger.log('  ' + row[COL.TERM] + ' → ' + status);
    statuses[i] = [status];
    if (status.indexOf('ERROR') === 0) failed++; else applied++;
  });

  if (!context.preview && applied + failed) sheet.getRange(2, COL.STATUS + 1, rows.length, 1).setValues(statuses);
  Logger.log(applied + ' ' + (context.preview ? 'would be applied' : 'applied') + ', ' + failed + ' errors' +
    (applied + failed ? '' : ' — no ticked rows with an empty Status.'));
}

/**
 * The "Search terms" tab, after checking its columns: with a different column order the IDs would be
 * read from the wrong place and a negative could land in the wrong ad group or campaign.
 */
function openTab() {
  if (!/docs\.google\.com\/spreadsheets\/d\//.test(CONFIG.spreadsheetUrl)) {
    throw new Error('CONFIG.spreadsheetUrl is missing or is not a Google Sheets URL. ' +
      'Use the same URL as in negative-keyword-suggestions.js.');
  }
  var spreadsheet;
  try {
    spreadsheet = SpreadsheetApp.openByUrl(CONFIG.spreadsheetUrl);
  } catch (e) {
    throw new Error('Could not open the Google Sheet in CONFIG.spreadsheetUrl. Check the URL and that the ' +
      'Google account you authorized the script with can edit the Sheet. (' + (e.message || e) + ')');
  }
  var sheet = spreadsheet.getSheetByName(TAB_NAME);
  if (!sheet) throw new Error('The Sheet has no "' + TAB_NAME + '" tab. Run negative-keyword-suggestions.js first.');
  if (sheet.getRange(1, 1, 1, HEADER.length).getValues()[0].join('|') !== HEADER.join('|')) {
    throw new Error('The "' + TAB_NAME + '" tab has different columns than this script expects. ' +
      'Nothing was applied. Use the same version of both scripts.');
  }
  return sheet;
}

// ==================================== CHANGES ====================================

function applyRow(row, context) {
  try {
    var keyword = buildKeyword(row);
    var result = AdsApp.mutate(buildOperation(String(row[COL.LEVEL]).trim(), row, keyword, context));
    if (!result.isSuccessful()) return 'ERROR: ' + result.getErrorMessages().join('; ');
    return (context.preview ? 'Preview OK ' : 'Applied ') + context.today;
  } catch (e) {
    return 'ERROR: ' + (e.message || e);
  }
}

function buildKeyword(row) {
  var text = String(row[COL.TEXT]).trim();
  var matchType = String(row[COL.MATCH]).trim().toUpperCase();
  if (!text) throw new Error('"Negative keyword" is empty');
  if (MATCH_TYPES.indexOf(matchType) === -1) throw new Error('unknown match type "' + row[COL.MATCH] + '"');
  return { text: text, matchType: matchType };
}

function buildOperation(level, row, keyword, context) {
  if (level === 'ad group') {
    return { adGroupCriterionOperation: { create: {
      adGroup: context.customer + '/adGroups/' + requireId(row[COL.AD_GROUP_ID], 'ad group'),
      negative: true, keyword: keyword } } };
  }
  if (level === 'campaign') {
    return { campaignCriterionOperation: { create: {
      campaign: context.customer + '/campaigns/' + requireId(row[COL.CAMPAIGN_ID], 'campaign'),
      negative: true, keyword: keyword } } };
  }
  if (level === 'account' || level.indexOf(LIST_PREFIX) === 0) {
    return { sharedCriterionOperation: { create: { sharedSet: findSharedSet(level, context), keyword: keyword } } };
  }
  throw new Error('unknown level "' + level + '" (use ad group / campaign / account / ' + LIST_PREFIX + 'List name)');
}

function requireId(id, level) {
  if (!String(id)) throw new Error('this row has no ' + level + ' ID (Performance Max has no ad groups) — choose another level');
  return String(id);
}

/** The resource name of the account-level list, or of a negative keyword list found by name. */
function findSharedSet(level, context) {
  if (!context.sharedSets) context.sharedSets = loadSharedSets();

  if (level === 'account') {
    if (!context.sharedSets.account) {
      throw new Error('the account has no account-level negative keyword list — create one in Google Ads first');
    }
    return context.sharedSets.account;
  }
  var name = level.slice(LIST_PREFIX.length).trim();
  if (!context.sharedSets.byName[name]) throw new Error('there is no negative keyword list named "' + name + '"');
  return context.sharedSets.byName[name];
}

function loadSharedSets() {
  var sets = { account: null, byName: {} };

  var lists = AdsApp.search('SELECT shared_set.name, shared_set.resource_name FROM shared_set ' +
    "WHERE shared_set.type = 'NEGATIVE_KEYWORDS' AND shared_set.status = 'ENABLED'");
  while (lists.hasNext()) {
    var list = lists.next();
    sets.byName[list.sharedSet.name] = list.sharedSet.resourceName;
  }

  var links = AdsApp.search('SELECT customer_negative_criterion.negative_keyword_list.shared_set ' +
    "FROM customer_negative_criterion WHERE customer_negative_criterion.type = 'NEGATIVE_KEYWORD_LIST'");
  if (links.hasNext()) sets.account = links.next().customerNegativeCriterion.negativeKeywordList.sharedSet;

  return sets;
}

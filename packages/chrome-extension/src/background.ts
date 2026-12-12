import { inspectDomain } from 'homograph-guard';
import { getBadgeState } from './lib/badge.js';
import { isAllowlisted, addToAllowlist } from './lib/allowlist.js';
import type { ExtensionMessage, AnalyzeResponse } from './lib/messaging.js';

function isAnalyzableUrl(url: string | undefined): url is string {
  return Boolean(url) && /^https?:\/\//i.test(url!);
}

async function updateBadgeForTab(tabId: number, url: string | undefined): Promise<void> {
  if (!isAnalyzableUrl(url)) {
    await chrome.action.setBadgeText({ tabId, text: '' });
    return;
  }

  const result = inspectDomain(url);
  const allowlisted = await isAllowlisted(result.hostname);
  const badge = getBadgeState(result.riskLevel, allowlisted);

  await chrome.action.setBadgeText({ tabId, text: badge.text });
  await chrome.action.setBadgeBackgroundColor({ tabId, color: badge.color });
  await chrome.action.setTitle({ tabId, title: badge.title });

  if (result.riskLevel === 'high' && !allowlisted) {
    chrome.tabs.sendMessage(tabId, { type: 'SHOW_BANNER', result } satisfies ExtensionMessage).catch(() => {
      // Content script may not be injectable on this page (e.g. chrome:// URLs) - ignore.
    });
  } else {
    chrome.tabs.sendMessage(tabId, { type: 'HIDE_BANNER' } satisfies ExtensionMessage).catch(() => {});
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' || changeInfo.url) {
    void updateBadgeForTab(tabId, tab.url ?? changeInfo.url);
  }
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId, (tab) => {
    void updateBadgeForTab(tabId, tab?.url);
  });
});

chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  if (message.type === 'ANALYZE') {
    (async () => {
      const result = inspectDomain(message.url);
      const allowlisted = await isAllowlisted(result.hostname);
      const response: AnalyzeResponse = { type: 'ANALYZE_RESULT', result, isAllowlisted: allowlisted };
      sendResponse(response);
    })();
    return true;
  }

  if (message.type === 'TRUST_DOMAIN') {
    (async () => {
      await addToAllowlist(message.hostname);
      const tabId = sender.tab?.id;
      if (tabId !== undefined) {
        await updateBadgeForTab(tabId, sender.tab?.url);
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

  return false;
});

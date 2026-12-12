import type { InspectDomainResult } from 'homograph-guard';

/** Sent by the content script (or popup) to ask the background worker to analyze a URL. */
export interface AnalyzeRequest {
  type: 'ANALYZE';
  url: string;
}

export interface AnalyzeResponse {
  type: 'ANALYZE_RESULT';
  result: InspectDomainResult;
  isAllowlisted: boolean;
}

/** Sent by the content script's banner "Trust this domain" button. */
export interface TrustDomainRequest {
  type: 'TRUST_DOMAIN';
  hostname: string;
}

/** Pushed by the background worker to the content script to render (or hide) the warning banner. */
export interface ShowBannerMessage {
  type: 'SHOW_BANNER';
  result: InspectDomainResult;
}

export interface HideBannerMessage {
  type: 'HIDE_BANNER';
}

export type ExtensionMessage =
  | AnalyzeRequest
  | AnalyzeResponse
  | TrustDomainRequest
  | ShowBannerMessage
  | HideBannerMessage;

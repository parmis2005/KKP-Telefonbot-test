export type CallCategory =
  | 'general-inquiry'
  | 'callback-request'
  | 'document-question'
  | 'appointment-request'
  | 'handover-needed'
  | 'unknown';

export interface CapturedCallerDetails {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  fileReference?: string;
  company?: string;
  callbackReason?: string;
  concernSummary?: string;
  preferredCallbackTime?: string;
}

export interface CallLogEntry {
  id: string;
  direction: 'inbound' | 'outbound';
  phoneNumber?: string;
  callSid?: string;
  category?: CallCategory;
  status: 'received' | 'simulated' | 'queued' | 'completed' | 'failed';
  details?: CapturedCallerDetails;
  createdAt: string;
  notes?: string;
}

export interface OutboundCallRequest {
  phoneNumber: string;
  confirmed: boolean;
  callbackReason: string;
  contactName?: string;
  fileReference?: string;
}

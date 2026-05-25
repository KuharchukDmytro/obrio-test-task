import { PushPayload } from '../types/push-payload.type';

export interface IPushProvider {
  send(payload: PushPayload): Promise<void>;
}

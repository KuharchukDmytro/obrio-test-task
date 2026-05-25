import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { IPushProvider } from '../push-provider.interface';
import { PushPayload } from '../../types/push-payload.type';

@Injectable()
export class HttpPushProvider implements IPushProvider {
  private readonly logger = new Logger(HttpPushProvider.name);
  private readonly endpoint: string;

  constructor(config: ConfigService) {
    const endpoint = config.get<string>('PUSH_NOTIFICATION_ENDPOINT');

    if (!endpoint) {
      throw new Error('PUSH_NOTIFICATION_ENDPOINT is not defined');
    }

    this.endpoint = endpoint;
  }

  async send(payload: PushPayload): Promise<void> {
    this.logger.log(`Sending push notification to user ${payload.userId}`);

    await axios.post(this.endpoint, payload);

    this.logger.log(
      `Push notification sent successfully for user ${payload.userId}`,
    );
  }
}

export const PROCESSED_EVENTS_REPOSITORY = Symbol(
  'PROCESSED_EVENTS_REPOSITORY',
);

export interface ProcessedEventsRepository {
  hasProcessed(eventId: string): Promise<boolean>;
  tryMarkProcessed(eventId: string, eventType: string): Promise<boolean>;
}

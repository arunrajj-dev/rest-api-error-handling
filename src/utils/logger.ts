export type LogEvent = {
  event:
    | 'request'
    | 'request_error'
    | 'background_error'
    | 'listening'
    | 'listen_error';
  requestId?: string;
  route?: string;
  method?: string;
  status?: number;
  durationMs?: number;
  code?: string;
  category?: 'client' | 'operational' | 'programming';
  headersSent?: boolean;
  outcome?: 'finished' | 'aborted';
  port?: number;
};

export type Logger = (
  level: 'info' | 'warn' | 'error',
  record: LogEvent,
) => void;
export const logger: Logger = (level, record) => {
  const stream = level === 'info' ? process.stdout : process.stderr;
  stream.write(
    JSON.stringify({ time: new Date().toISOString(), level, ...record }) + '\n',
  );
};

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

type LogContext = Record<string, unknown>;

export interface Logger {
  child(bindings: LogContext): Logger;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
  debug(message: string, context?: LogContext): void;
}

const writeLog = (level: LogLevel, message: string, context?: LogContext): void => {
  const payload = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...(context ?? {})
  };

  const line = JSON.stringify(payload);
  if (level === 'error') {
    console.error(line);
    return;
  }

  if (level === 'warn') {
    console.warn(line);
    return;
  }

  console.log(line);
};

const createLogger = (bindings: LogContext = {}): Logger => {
  const logWithBindings =
    (level: LogLevel) =>
    (message: string, context?: LogContext): void => {
      writeLog(level, message, { ...bindings, ...(context ?? {}) });
    };

  return {
    child(extraBindings: LogContext): Logger {
      return createLogger({ ...bindings, ...extraBindings });
    },
    info: logWithBindings('info'),
    warn: logWithBindings('warn'),
    error: logWithBindings('error'),
    debug: logWithBindings('debug')
  };
};

export const logger = createLogger({ service: 'kkp-telefonbot' });

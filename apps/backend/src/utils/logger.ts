type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => {
    log('info', message, meta);
  },
  warn: (message: string, meta?: Record<string, unknown>) => {
    log('warn', message, meta);
  },
  error: (message: string, meta?: Record<string, unknown>) => {
    log('error', message, meta);
  },
  debug: (message: string, meta?: Record<string, unknown>) => {
    if (process.env.NODE_ENV !== 'production') {
      log('debug', message, meta);
    }
  },
};

function log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  // Privacy safeguard: Ensure sensitive message contents or passwords are never logged
  const safeMeta = meta ? sanitizeMeta(meta) : undefined;
  const output = {
    timestamp,
    level,
    message,
    ...(safeMeta ? { meta: safeMeta } : {}),
  };
  
  if (level === 'error') {
    console.error(JSON.stringify(output));
  } else if (level === 'warn') {
    console.warn(JSON.stringify(output));
  } else {
    console.log(JSON.stringify(output));
  }
}

function sanitizeMeta(meta: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = { ...meta };
  const sensitiveKeys = ['password', 'token', 'secret', 'messageText', 'authorization'];
  
  for (const key of Object.keys(sanitized)) {
    if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
      sanitized[key] = '[REDACTED]';
    }
  }
  return sanitized;
}

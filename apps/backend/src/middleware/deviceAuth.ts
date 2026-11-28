import { Request, Response, NextFunction } from 'express';
import { Device, IDeviceDocument } from '../models/Device.js';
import { sendError } from '../utils/response.js';

declare global {
  namespace Express {
    interface Request {
      device?: IDeviceDocument;
    }
  }
}

/**
 * Strict single-device authorization middleware
 * Checks that the caller device is registered to the user and is in 'authorized' status.
 */
export async function requireAuthorizedDevice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userId = req.user?.id;
  const deviceId = req.headers['x-device-id'] as string || req.user?.deviceId;

  if (!userId) {
    sendError(res, 'UNAUTHORIZED', 'User authentication required', 401);
    return;
  }

  if (!deviceId) {
    sendError(
      res,
      'DEVICE_ID_REQUIRED',
      'X-Device-Id header is required to verify single-device authorization',
      400
    );
    return;
  }

  try {
    const device = await Device.findOne({
      _id: deviceId,
      userId,
    });

    if (!device) {
      sendError(res, 'DEVICE_NOT_FOUND', 'Device record not found for this account', 404);
      return;
    }

    if (device.authorizationStatus !== 'authorized') {
      sendError(
        res,
        'DEVICE_NOT_AUTHORIZED',
        `Device authorization status is ${device.authorizationStatus}. Only single authorized devices can synchronize data.`,
        403
      );
      return;
    }

    // Touch last seen timestamp
    device.lastSeenAt = new Date();
    await device.save();

    req.device = device;
    next();
  } catch (error) {
    next(error);
  }
}

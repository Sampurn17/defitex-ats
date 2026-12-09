/**
 * Middleware that blocks write operations when the x-user-role header is "Viewer".
 */
export const blockViewerWrites = (req, res, next) => {
  const role = req.get('x-user-role')?.trim().toLowerCase();

  if (role === 'viewer') {
    return res.status(403).json({
      error: 'Forbidden: Viewers have read-only access and cannot modify data.',
    });
  }

  return next();
};

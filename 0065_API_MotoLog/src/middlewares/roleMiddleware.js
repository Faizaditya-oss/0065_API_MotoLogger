const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Autentikasi diperlukan',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak: Role tidak memiliki izin',
        code: 'FORBIDDEN',
        requiredRoles: allowedRoles,
        currentRole: req.user.role,
      });
    }

    next();
  };
};

const adminOnly = roleMiddleware('admin');
const mekanikOnly = roleMiddleware('mekanik');
const pelangganOnly = roleMiddleware('pelanggan');
const adminOrMekanik = roleMiddleware('admin', 'mekanik');

const canManageUsers = roleMiddleware('admin');
const canManagePelanggan = roleMiddleware('admin', 'mekanik');
const canManageKendaraan = roleMiddleware('admin', 'mekanik');
const canManageSparepart = roleMiddleware('admin');
const canManageServis = roleMiddleware('admin', 'mekanik');

const canViewAll = roleMiddleware('admin');
const canViewOwn = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Autentikasi diperlukan',
      code: 'AUTH_REQUIRED',
    });
  }
  next();
};

module.exports = {
  roleMiddleware,
  adminOnly,
  mekanikOnly,
  pelangganOnly,
  adminOrMekanik,
  canManageUsers,
  canManagePelanggan,
  canManageKendaraan,
  canManageSparepart,
  canManageServis,
  canViewAll,
  canViewOwn,
};
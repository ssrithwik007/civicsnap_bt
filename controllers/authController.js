const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { handleControllerError, sendError } = require('../utils/httpErrors');

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizePhone(value) {
  return String(value || '').trim();
}

function resolveCitizenIdentifier(identifier) {
  const normalizedValue = String(identifier || '').trim();

  if (/^\d{10}$/.test(normalizedValue)) {
    return { phone: normalizedValue };
  }

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedValue)) {
    return { email: normalizeEmail(normalizedValue) };
  }

  return null;
}

function buildSafeUser(user) {
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email || '',
    phone: user.phone || '',
    department: user.department?._id || user.department || null,
    departmentName: user.department?.name || '',
    dept: user.department?.name || '',
    isFlagged: Boolean(user.isFlagged),
  };
}

function buildDuplicateIdentifierQuery(identifier) {
  return [identifier.phone ? { phone: identifier.phone } : null, identifier.email ? { email: identifier.email } : null].filter(Boolean);
}

function sendDuplicateIdentifierError(res, duplicateUser) {
  const roleLabel = duplicateUser?.role ? `${duplicateUser.role} account` : 'account';
  return sendError(res, 409, `That mobile number or email is already in use by another ${roleLabel}.`);
}

function buildRoleCredentialMessage(role) {
  if (role === 'admin') {
    return 'That admin email or password did not match our records.';
  }

  if (role === 'officer') {
    return 'That officer email or password did not match our records.';
  }

  return 'That email or password did not match our records.';
}

function buildCitizenCredentialMessage() {
  return 'That mobile number or email and password combination did not match our records.';
}

function isUserInactive(user) {
  return user && user.isActive === false;
}

function buildRoleQuery(role, email) {
  return { role, email };
}

function buildInactiveAccountMessage(role) {
  if (role === 'admin') {
    return 'This admin account has been deactivated. Please contact support.';
  }

  if (role === 'officer') {
    return 'This officer account has been deactivated. Please contact an administrator.';
  }

  return 'This account has been deactivated.';
}

function buildInactiveCitizenMessage() {
  return 'This citizen account has been deactivated. Please contact support.';
}

function signToken(user) {
  return new Promise((resolve, reject) => {
    jwt.sign(
      { user: buildSafeUser(user) },
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
      (error, token) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(token);
      },
    );
  });
}

async function sendAuthResponse(res, user) {
  const token = await signToken(user);
  res.json({ token, user: buildSafeUser(user) });
}

function loginByRole(role) {
  return async (req, res) => {
    const email = normalizeEmail(req.body.email || req.body.identifier || req.body.username);
    const password = String(req.body.password || '');

    if (!email || !password) {
      return sendError(res, 400, 'Email and password are required.');
    }

    try {
      const user = await User.findOne(buildRoleQuery(role, email)).populate('department', 'name');
      if (!user) {
        return sendError(res, 401, buildRoleCredentialMessage(role));
      }

      if (isUserInactive(user)) {
        return sendError(res, 403, buildInactiveAccountMessage(role));
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return sendError(res, 401, buildRoleCredentialMessage(role));
      }

      await sendAuthResponse(res, user);
    } catch (err) {
      handleControllerError(res, err, 'Unable to sign in right now. Please try again.');
    }
  };
}

const registerCitizen = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const password = String(req.body.password || '');
  const identifier = resolveCitizenIdentifier(req.body.identifier);

  if (!name) {
    return sendError(res, 400, 'Please enter your name.');
  }

  if (!identifier) {
    return sendError(res, 400, 'Use a 10-digit mobile number or a valid email address.');
  }

  if (password.length < 6) {
    return sendError(res, 400, 'Password must be at least 6 characters.');
  }

  try {
    const duplicateUser = await User.findOne({
      $or: buildDuplicateIdentifierQuery(identifier),
    }).select('role email phone');

    if (duplicateUser) {
      return sendDuplicateIdentifierError(res, duplicateUser);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const citizen = await User.create({
      role: 'citizen',
      name,
      passwordHash,
      phone: identifier.phone,
      email: identifier.email,
      isActive: true,
    });

    await sendAuthResponse(res, citizen);
  } catch (err) {
    if (err?.code === 11000) {
      return sendError(res, 409, 'That mobile number or email is already in use.');
    }

    handleControllerError(res, err, 'Unable to create the citizen account right now. Please try again.');
  }
};

const loginCitizen = async (req, res) => {
  const password = String(req.body.password || '');
  const identifier = resolveCitizenIdentifier(req.body.identifier || req.body.email || req.body.phone);

  if (!identifier || !password) {
    return sendError(res, 400, 'Enter your mobile number or email and password.');
  }

  try {
    const citizen = await User.findOne({
      role: 'citizen',
      ...identifier,
    }).populate('department', 'name');

    if (!citizen) {
      return sendError(res, 401, buildCitizenCredentialMessage());
    }

    if (isUserInactive(citizen)) {
      return sendError(res, 403, buildInactiveCitizenMessage());
    }

    const isMatch = await bcrypt.compare(password, citizen.passwordHash);
    if (!isMatch) {
      return sendError(res, 401, buildCitizenCredentialMessage());
    }

    await sendAuthResponse(res, citizen);
  } catch (err) {
    handleControllerError(res, err, 'Unable to sign in right now. Please try again.');
  }
};

module.exports = { loginByRole, registerCitizen, loginCitizen, buildSafeUser };

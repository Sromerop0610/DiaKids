import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : value;
}

function normalizeLower(value) {
  const v = normalizeString(value);
  return typeof v === "string" ? v.toLowerCase() : v;
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function createAuthController(database) {
  return {
    async register(req, res) {
      const body = req.body || {};
      const role = normalizeLower(body.role);
      const username = normalizeLower(body.username);
      const password = body.password;
      const displayName = normalizeString(body.displayName);

      if (role !== "nino" && role !== "tutor") {
        return res.status(400).json({ status: "error", message: "Rol inválido" });
      }
      if (typeof username !== "string" || username.length < 3) {
        return res.status(400).json({ status: "error", message: "Nombre de usuario inválido" });
      }
      if (typeof password !== "string" || password.length < 6) {
        return res.status(400).json({ status: "error", message: "La contraseña debe tener al menos 6 caracteres" });
      }
      if (typeof displayName !== "string" || displayName.length < 1) {
        return res.status(400).json({ status: "error", message: "El nombre para mostrar es obligatorio" });
      }

      const existingUser = await database.users.findOne({ username });
      if (existingUser) {
        return res.status(400).json({ status: "error", message: "El nombre de usuario ya está en uso" });
      }

      const userDoc = {
        role,
        username,
        passwordHash: await bcrypt.hash(password, 10),
        displayName,
        createdAt: new Date(),
      };

      if (role === "tutor") {
        const email = normalizeLower(body.email);
        if (!isValidEmail(email)) {
          return res.status(400).json({ status: "error", message: "Correo electrónico inválido" });
        }
        const existingEmail = await database.users.findOne({ email });
        if (existingEmail) {
          return res.status(400).json({ status: "error", message: "El correo ya está en uso" });
        }
        userDoc.email = email;
      }

      const result = await database.users.insertOne(userDoc);
      const userResponse = {
        id: result.insertedId.toString(),
        role: userDoc.role,
        username: userDoc.username,
        displayName: userDoc.displayName,
      };
      if (role === "tutor") {
        userResponse.email = userDoc.email;
      }

      return res.status(201).json({ status: "ok", user: userResponse });
    },

    async login(req, res) {
      const body = req.body || {};
      const username = normalizeLower(body.username);
      const password = body.password;

      if (typeof username !== "string" || username.length < 1 || typeof password !== "string" || password.length < 1) {
        return res.status(400).json({ status: "error", message: "Datos inválidos" });
      }

      const user = await database.users.findOne({ username });
      if (!user) {
        return res.status(401).json({ status: "error", message: "Credenciales inválidas" });
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ status: "error", message: "Credenciales inválidas" });
      }

      const token = jwt.sign(
        { sub: user._id.toString(), role: user.role, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1h" },
      );

      const userResponse = {
        id: user._id.toString(),
        role: user.role,
        username: user.username,
        displayName: user.displayName,
      };
      if (user.role === "tutor" && user.email) {
        userResponse.email = user.email;
      }

      return res.status(200).json({ status: "ok", token, user: userResponse });
    },
  };
}

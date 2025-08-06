require("dotenv").config();
const express = require("express");
const mongoose = require("./utils/db");
const { body, validationResult } = require("express-validator");
const bcrypt = require("bcrypt");
const expressLayout = require("express-ejs-layouts");
const Userdata = require("./models/usertemplate");
const Saldo = require("./models/saldotemplate");
const session = require("express-session");
const connectFlash = require("connect-flash");
const app = express();
const port = process.env.PORT;
const multer = require("multer");
const path = require("path");

app.use(express.static("public"));
app.use(expressLayout);
app.set("view engine", "ejs");
app.set("layout", "./layouts/main");

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  })
);

app.use(connectFlash());
app.use((req, res, next) => {
  res.locals.success_msg = req.flash("success_msg");
  res.locals.error_msg = req.flash("error_msg");
  next();
});
app.use(express.urlencoded({ extended: true }));

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error("File harus berupa gambar: .jpg, .jpeg, .png"));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: fileFilter,
});

const middleware = (req, res, next) => {
  if (req.session.user_id) {
    next();
  } else {
    res.redirect("/login");
  }
};

const reversemiddleware = (req, res, next) => {
  if (req.session.user_id) {
    res.redirect("/dashboard");
  } else {
    next();
  }
};

app.get("/", middleware, (req, res) => {
  res.render("index", {
    judul: "Money-Drop",
  });
});

app.get("/dashboard", middleware, (req, res) => {
  res.render("dashboard", {
    judul: "Money-Drop | Dashboard",
  });
});

app.get("/login", reversemiddleware, (req, res) => {
  res.render("login", {
    navb: false,
    judul: "Money-Drop | Login",
  });
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await Userdata.findOne({ email });
  if (user) {
    const result = await bcrypt.compare(password, user.password);
    if (result) {
      req.session.user_id = user._id;
      res.redirect("/dashboard");
    } else {
      req.flash("error_msg", "Password tidak sesuai!");
      res.redirect("/login");
    }
  } else {
    req.flash("error_msg", "Email tidak ditemukan!");
    res.redirect("/login");
  }
});

app.get("/register", reversemiddleware, (req, res) => {
  res.render("register", {
    navb: false,
    judul: "Money-Drop | Register",
  });
});

app.post(
  "/register",
  [
    body("email").isEmail().withMessage("Email tidak valid"),
    body("Username")
      .isLength({ min: 6 })
      .withMessage("Username minimal 6 karakter")
      .custom(async (value) => {
        const user = await Userdata.findOne({ name: value });
        if (user) {
          throw new Error("Username sudah digunakan");
        }
        return true;
      }),
    body("password").isLength({ min: 6 }).withMessage("Password minimal 6 karakter"),
    body("password2").custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Password tidak sesuai");
      }
      return true;
    }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map((err) => err.msg);
      req.flash("error_msg", errorMessages.join(", "));
      return res.redirect("/register");
    }
    const { email, Username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new Userdata({
      email,
      name: Username,
      password: hashedPassword,
    });
    await user.save();
    req.flash("success_msg", "Registrasi berhasil!");
    res.redirect("/login");
  }
);

app.get("/saldo", middleware, async (req, res) => {
  const saldo = await Saldo.find({ UserId: req.session.user_id }).sort({ Tanggal: -1 });

  const totalSaldo = saldo.reduce((acc, t) => {
    return acc + (t.JenisTranskaksi === "pemasukan" ? t.Nominal : -t.Nominal);
  }, 0);
  res.render("saldo", {
    judul: "Money-Drop | Pemasukan",
    totalSaldo,
    saldo,
  });
});

app.get("/saldo/tambah", middleware, (req, res) => {
  res.render("saldo-tambah-transaksi", {
    navb: false,
    judul: "Money-Drop | Tambah Pemasukan",
  });
});

app.post("/saldo/tambah", upload.single("BuktiTransaksi"), [body("Transaksi").not().isEmpty().withMessage("Transaksi tidak boleh kosong"), body("Nominal").not().isEmpty().withMessage("Nominal tidak boleh kosong")], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((err) => err.msg);
    req.flash("error_msg", errorMessages.join(", "));
    return res.redirect("/saldo/tambah");
  }

  const { Transaksi, Nominal: nominalRaw, JenisTranskaksi, Catatan, tanggal, waktu } = req.body;

  const Nominal = parseInt(nominalRaw.replace(/\./g, ""), 10);

  if (isNaN(Nominal) || Nominal < 1 || Nominal > 1_000_000_000_000) {
    req.flash("error_msg", "Nominal tidak valid atau terlalu besar");
    return res.redirect("/saldo/tambah");
  }

  const BuktiTransaksi = req.file ? req.file.filename : "";
  const Tanggal = tanggal && waktu ? new Date(`${tanggal}T${waktu}`) : new Date();
  const UserId = req.session.user_id;

  const transaksi = new Saldo({
    Transaksi,
    Nominal,
    JenisTranskaksi,
    Catatan,
    BuktiTransaksi,
    Tanggal,
    UserId,
  });

  try {
    await transaksi.save();
    req.flash("success_msg", "Transaksi berhasil ditambahkan!");
    res.redirect("/saldo");
  } catch (err) {
    console.error("Gagal menyimpan transaksi:", err);
    req.flash("error_msg", "Terjadi kesalahan saat menyimpan transaksi");
    res.redirect("/saldo/tambah");
  }
});

app.get("/saldo/detail/:id", middleware, async (req, res) => {
  const transaksi = await Saldo.findById(req.params.id);
  res.render("saldo-detail-transaksi", {
    judul: "Money-Drop | Detail Transaksi",
    transaksi,
  });
});
app.post("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

app.use("/", (req, res) => {
  res.status(404);
  res.render("404", {
    layout: "layouts/main",
    judul: "Halaman tidak ditemukan",
  });
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

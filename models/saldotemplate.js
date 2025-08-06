const mongoose = require("mongoose");

const transaksiSchema = new mongoose.Schema({
  Transaksi: {
    type: String,
    required: true,
  },
  Nominal: {
    type: Number,
    required: true,
  },
  JenisTranskaksi: {
    type: String,
    enum: ["pemasukan", "pengeluaran"],
    required: true,
  },
  Catatan: {
    type: String,
    default: "",
  },
  BuktiTransaksi: {
    type: String,
    default: null,
  },
  Tanggal: {
    type: Date,
    default: Date.now,
    required: true,
  },
  UserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Userdata",
    required: true,
  },
});

module.exports = mongoose.model("Transaksi", transaksiSchema, "transaksi_data");

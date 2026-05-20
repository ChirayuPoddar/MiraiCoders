const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['Admin', 'Student'], default: 'Student' },
    avatar: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    preferences: {
      darkMode: { type: Boolean, default: false },
      themeColor: { type: String, default: '#2563eb' },
      notifications: { type: Boolean, default: true },
      autoSync: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
